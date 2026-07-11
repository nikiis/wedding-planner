import { db, ensureDbReady } from "./index";
import { generateId } from "../helpers";
import { getSeatCount, getTableDimensions, CEREMONY_SEAT_SIZE } from "../seatingLayout";
import { getSeatingLayoutMeta } from "../seatingConstants";
import { normalizeOnboardingStep } from "../onboarding";
import { normalizeVenue, toVenueFields } from "../venueHelpers";
import { emitPlanChange } from "../sync/planChangeBus";
import type {
  Budget,
  BudgetLineItem,
  Guest,
  Bridesmaid,
  BridesmaidWithGuest,
  OnboardingStep,
  TaskStatus,
  VenuePreference,
  WeddingDate,
  WeddingPlan,
  WeddingTask,
  SeatingLayoutType,
  SeatingRoom,
  SeatingTable,
  SeatAssignment,
  CateringMenu,
  MenuItem,
  MenuCourse,
  ItineraryEvent,
  DecorationItem,
  DecorationImage,
} from "../types";

function touchPlan(planId: string): void {
  emitPlanChange(planId);
}

async function getOrCreatePlan(): Promise<WeddingPlan> {
  await ensureDbReady();
  const existing = await db.plans.toCollection().first();
  if (existing) {
    return {
      ...existing,
      onboarding_step: normalizeOnboardingStep(existing.onboarding_step),
    };
  }

  const now = new Date().toISOString();
  const plan: WeddingPlan = {
    id: generateId(),
    title: "My Wedding",
    onboarding_step: "welcome",
    created_at: now,
    updated_at: now,
  };
  await db.plans.add(plan);
  return plan;
}

function withNormalizedStep(plan: WeddingPlan): WeddingPlan {
  return {
    ...plan,
    onboarding_step: normalizeOnboardingStep(plan.onboarding_step),
  };
}

export const planRepo = {
  async get(): Promise<WeddingPlan | null> {
    await ensureDbReady();
    const plan = await db.plans.toCollection().first();
    return plan ? withNormalizedStep(plan) : null;
  },

  async getOrCreate(): Promise<WeddingPlan> {
    return getOrCreatePlan();
  },

  async updateMeta(
    data: Partial<Pick<WeddingPlan, "title" | "onboarding_step" | "bride_name" | "groom_name">>,
  ): Promise<WeddingPlan> {
    const plan = await getOrCreatePlan();
    const updated: WeddingPlan = {
      ...plan,
      ...data,
      onboarding_step: data.onboarding_step
        ? normalizeOnboardingStep(data.onboarding_step)
        : plan.onboarding_step,
      updated_at: new Date().toISOString(),
    };
    await db.plans.put(updated);
    touchPlan(updated.id);
    return updated;
  },
};

export const dateRepo = {
  async get(planId: string): Promise<WeddingDate | null> {
    await ensureDbReady();
    return (await db.weddingDates.where("plan_id").equals(planId).first()) ?? null;
  },

  async update(planId: string, data: Omit<WeddingDate, "id" | "plan_id"> & { id?: string }): Promise<WeddingDate> {
    await ensureDbReady();
    const existing = await db.weddingDates.where("plan_id").equals(planId).first();
    const record: WeddingDate = {
      id: existing?.id ?? data.id ?? generateId(),
      plan_id: planId,
      date_type: data.date_type,
      exact_date: data.exact_date,
      range_start: data.range_start,
      range_end: data.range_end,
      season: data.season,
      year: data.year,
    };
    await db.weddingDates.put(record);
    touchPlan(planId);
    return record;
  },
};

export const budgetRepo = {
  async get(planId: string): Promise<Budget | null> {
    await ensureDbReady();
    return (await db.budgets.where("plan_id").equals(planId).first()) ?? null;
  },

  async update(planId: string, total_cents: number, currency: string): Promise<Budget> {
    await ensureDbReady();
    const existing = await db.budgets.where("plan_id").equals(planId).first();
    const record: Budget = {
      id: existing?.id ?? generateId(),
      plan_id: planId,
      total_cents,
      currency,
    };
    await db.budgets.put(record);
    touchPlan(planId);
    return record;
  },

  async save(
    planId: string,
    data: {
      total_cents: number;
      currency: string;
      lineItems: Array<{ id?: string; label: string; amount_cents: number; sort_order: number; paid: boolean }>;
    },
  ): Promise<{ budget: Budget; lineItems: BudgetLineItem[] }> {
    await ensureDbReady();

    const budget = await this.update(planId, data.total_cents, data.currency);
    const lineItems = await budgetLineItemRepo.replaceAll(planId, data.lineItems);

    return { budget, lineItems };
  },
};

export const budgetLineItemRepo = {
  async list(planId: string): Promise<BudgetLineItem[]> {
    await ensureDbReady();
    const items = await db.budgetLineItems.where("plan_id").equals(planId).sortBy("sort_order");
    return items;
  },

  async replaceAll(
    planId: string,
    items: Array<{ id?: string; label: string; amount_cents: number; sort_order: number; paid: boolean }>,
  ): Promise<BudgetLineItem[]> {
    await ensureDbReady();

    return db.transaction("rw", db.budgetLineItems, async () => {
      await db.budgetLineItems.where("plan_id").equals(planId).delete();

      const records: BudgetLineItem[] = items
        .filter((item) => item.label.trim())
        .map((item, index) => ({
          id: item.id ?? generateId(),
          plan_id: planId,
          label: item.label.trim(),
          amount_cents: item.amount_cents,
          sort_order: item.sort_order ?? index,
          paid: item.paid ?? false,
        }));

      if (records.length > 0) {
        await db.budgetLineItems.bulkAdd(records);
      }

      touchPlan(planId);
      return records;
    });
  },
};

export const guestRepo = {
  async list(planId: string): Promise<Guest[]> {
    await ensureDbReady();
    return db.guests.where("plan_id").equals(planId).toArray();
  },

  async upsert(planId: string, data: Omit<Guest, "id" | "plan_id"> & { id?: string }): Promise<Guest> {
    await ensureDbReady();
    const record: Guest = {
      id: data.id ?? generateId(),
      plan_id: planId,
      name: data.name.trim(),
      email: data.email?.trim() || undefined,
      telephone: data.telephone?.trim() || null,
      group_label: data.group_label?.trim() || undefined,
      side: data.side,
      address_house_number: data.address_house_number?.trim() || undefined,
      address_street: data.address_street?.trim() || undefined,
      address_line2: data.address_line2?.trim() || undefined,
      address_city: data.address_city?.trim() || undefined,
      address_region: data.address_region?.trim() || undefined,
      address_postcode: data.address_postcode?.trim() || undefined,
      address_country: data.address_country?.trim() || undefined,
      rsvp_status: data.rsvp_status ?? "pending",
      attendance: data.attendance ?? "full_day",
      has_dietary_requirements: data.has_dietary_requirements ?? false,
      dietary_requirements: data.has_dietary_requirements
        ? data.dietary_requirements?.trim() || undefined
        : undefined,
    };
    await db.guests.put(record);
    touchPlan(planId);
    return record;
  },

  async delete(id: string): Promise<void> {
    await ensureDbReady();
    const guest = await db.guests.get(id);
    await bridesmaidRepo.removeByGuestId(id);
    await db.seatAssignments.where("guest_id").equals(id).delete();
    await db.guests.delete(id);
    if (guest) touchPlan(guest.plan_id);
  },

  async importCsv(planId: string, text: string): Promise<number> {
    await ensureDbReady();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    let count = 0;
    for (const line of lines) {
      const parts = line.split(",").map((p) => p.trim());
      const name = parts[0];
      if (!name) continue;

      await guestRepo.upsert(planId, {
        name,
        email: parts[1] || undefined,
        telephone: parts[2] || null,
        group_label: parts[3] || undefined,
        side: "unspecified",
        rsvp_status: "pending",
        attendance: "full_day",
        has_dietary_requirements: false,
      });
      count++;
    }
    touchPlan(planId);
    return count;
  },
};

export const venueRepo = {
  async get(planId: string): Promise<VenuePreference | null> {
    await ensureDbReady();
    const raw = await db.venuePreferences.where("plan_id").equals(planId).first();
    return raw ? normalizeVenue(raw) : null;
  },

  async update(
    planId: string,
    data: Omit<VenuePreference, "id" | "plan_id"> & { id?: string },
  ): Promise<VenuePreference> {
    await ensureDbReady();
    const existing = await db.venuePreferences.where("plan_id").equals(planId).first();
    const fields = toVenueFields(data);
    const record: VenuePreference = {
      id: existing?.id ?? data.id ?? generateId(),
      plan_id: planId,
      ...fields,
    };
    await db.venuePreferences.put(record);
    touchPlan(planId);
    return record;
  },
};

export const bridesmaidRepo = {
  async list(planId: string): Promise<BridesmaidWithGuest[]> {
    await ensureDbReady();
    const [bridesmaids, guests] = await Promise.all([
      db.bridesmaids.where("plan_id").equals(planId).sortBy("sort_order"),
      db.guests.where("plan_id").equals(planId).toArray(),
    ]);

    const guestMap = new Map(guests.map((guest) => [guest.id, guest]));

    return bridesmaids
      .map((bridesmaid) => {
        const guest = guestMap.get(bridesmaid.guest_id);
        if (!guest) return null;
        return { ...bridesmaid, guest };
      })
      .filter((item): item is BridesmaidWithGuest => item !== null);
  },

  async add(
    planId: string,
    data: { guest_id: string; role?: string; notes?: string },
  ): Promise<BridesmaidWithGuest> {
    await ensureDbReady();

    const guest = await db.guests.get(data.guest_id);
    if (!guest || guest.plan_id !== planId) {
      throw new Error("Guest not found");
    }

    const existing = await db.bridesmaids
      .where("plan_id")
      .equals(planId)
      .filter((item) => item.guest_id === data.guest_id)
      .first();

    if (existing) {
      throw new Error("Guest is already in the bridesmaid list");
    }

    const column = await db.bridesmaids.where("plan_id").equals(planId).toArray();
    const maxOrder = column.reduce((max, item) => Math.max(max, item.sort_order), -1);

    const record: Bridesmaid = {
      id: generateId(),
      plan_id: planId,
      guest_id: data.guest_id,
      role: data.role?.trim() || undefined,
      notes: data.notes?.trim() || undefined,
      sort_order: maxOrder + 1,
    };

    await db.bridesmaids.add(record);
    touchPlan(planId);
    return { ...record, guest };
  },

  async update(
    id: string,
    data: Partial<Pick<Bridesmaid, "role" | "notes">>,
  ): Promise<BridesmaidWithGuest> {
    await ensureDbReady();
    const existing = await db.bridesmaids.get(id);
    if (!existing) throw new Error("Bridesmaid not found");

    const guest = await db.guests.get(existing.guest_id);
    if (!guest) throw new Error("Guest not found");

    const updated: Bridesmaid = {
      ...existing,
      role: data.role !== undefined ? data.role.trim() || undefined : existing.role,
      notes: data.notes !== undefined ? data.notes.trim() || undefined : existing.notes,
    };

    await db.bridesmaids.put(updated);
    touchPlan(existing.plan_id);
    return { ...updated, guest };
  },

  async remove(id: string): Promise<void> {
    await ensureDbReady();
    const existing = await db.bridesmaids.get(id);
    await db.bridesmaids.delete(id);
    if (existing) touchPlan(existing.plan_id);
  },

  async removeByGuestId(guestId: string): Promise<void> {
    await ensureDbReady();
    await db.bridesmaids.where("guest_id").equals(guestId).delete();
  },
};

export const taskRepo = {
  async list(planId: string): Promise<WeddingTask[]> {
    await ensureDbReady();
    const tasks = await db.tasks.where("plan_id").equals(planId).sortBy("sort_order");
    return tasks;
  },

  async create(
    planId: string,
    data: { title: string; status?: TaskStatus; assignee?: string },
  ): Promise<WeddingTask> {
    await ensureDbReady();
    const existing = await db.tasks.where("plan_id").equals(planId).toArray();
    const status = data.status ?? "todo";
    const maxOrder = existing
      .filter((task) => task.status === status)
      .reduce((max, task) => Math.max(max, task.sort_order), -1);

    const record: WeddingTask = {
      id: generateId(),
      plan_id: planId,
      title: data.title.trim(),
      status,
      assignee: data.assignee?.trim() || undefined,
      sort_order: maxOrder + 1,
      created_at: new Date().toISOString(),
    };

    await db.tasks.add(record);
    touchPlan(planId);
    return record;
  },

  async update(
    id: string,
    data: Partial<Pick<WeddingTask, "title" | "status" | "assignee" | "sort_order">>,
  ): Promise<WeddingTask> {
    await ensureDbReady();
    const existing = await db.tasks.get(id);
    if (!existing) throw new Error("Task not found");

    const updated: WeddingTask = {
      ...existing,
      ...data,
      title: data.title !== undefined ? data.title.trim() : existing.title,
      assignee: data.assignee !== undefined ? data.assignee.trim() || undefined : existing.assignee,
    };

    await db.tasks.put(updated);
    touchPlan(existing.plan_id);
    return updated;
  },

  async move(planId: string, id: string, status: TaskStatus): Promise<WeddingTask> {
    await ensureDbReady();
    const existing = await db.tasks.get(id);
    if (!existing) throw new Error("Task not found");

    const columnTasks = await db.tasks
      .where("plan_id")
      .equals(planId)
      .filter((task) => task.status === status)
      .toArray();
    const maxOrder = columnTasks.reduce((max, task) => Math.max(max, task.sort_order), -1);

    return this.update(id, { status, sort_order: maxOrder + 1 });
  },

  async delete(id: string): Promise<void> {
    await ensureDbReady();
    const existing = await db.tasks.get(id);
    await db.tasks.delete(id);
    if (existing) touchPlan(existing.plan_id);
  },
};

export const seatingRepo = {
  async listRooms(planId: string): Promise<SeatingRoom[]> {
    await ensureDbReady();
    const rooms = await db.seatingRooms.where("plan_id").equals(planId).sortBy("sort_order");
    return rooms.filter((room) => room.layout_type === "reception");
  },

  async ensureDefaultRoom(planId: string): Promise<SeatingRoom[]> {
    await ensureDbReady();
    let rooms = await this.listRooms(planId);
    if (rooms.length > 0) return rooms;

    // Attach any orphan reception tables (e.g. old backup without seatingRooms).
    const receptionTables = await db.seatingTables
      .where("plan_id")
      .equals(planId)
      .filter((table) => (table.layout_type ?? "reception") === "reception")
      .toArray();

    const room: SeatingRoom = {
      id: generateId(),
      plan_id: planId,
      layout_type: "reception",
      name: "Main room",
      sort_order: 0,
    };
    await db.transaction("rw", db.seatingRooms, db.seatingTables, async () => {
      await db.seatingRooms.add(room);
      for (const table of receptionTables) {
        if (!table.room_id) {
          await db.seatingTables.update(table.id, { room_id: room.id });
        }
      }
    });
    touchPlan(planId);
    return [room];
  },

  async addRoom(planId: string, name?: string): Promise<SeatingRoom> {
    await ensureDbReady();
    const existing = await this.listRooms(planId);
    const nextOrder = existing.length === 0 ? 0 : Math.max(...existing.map((r) => r.sort_order)) + 1;
    const room: SeatingRoom = {
      id: generateId(),
      plan_id: planId,
      layout_type: "reception",
      name: (name?.trim() || `Room ${existing.length + 1}`).slice(0, 80),
      sort_order: nextOrder,
    };
    await db.seatingRooms.add(room);
    touchPlan(planId);
    return room;
  },

  async renameRoom(id: string, name: string): Promise<SeatingRoom> {
    await ensureDbReady();
    const existing = await db.seatingRooms.get(id);
    if (!existing) throw new Error("Room not found");
    const trimmed = name.trim();
    if (!trimmed) throw new Error("Room name is required");
    const updated: SeatingRoom = { ...existing, name: trimmed.slice(0, 80) };
    await db.seatingRooms.put(updated);
    touchPlan(existing.plan_id);
    return updated;
  },

  async deleteRoom(id: string): Promise<void> {
    await ensureDbReady();
    const existing = await db.seatingRooms.get(id);
    if (!existing) return;

    const siblings = await this.listRooms(existing.plan_id);
    if (siblings.length <= 1) {
      throw new Error("Keep at least one room for the reception layout.");
    }

    const tables = await db.seatingTables.where("room_id").equals(id).toArray();
    await db.transaction("rw", db.seatingRooms, db.seatingTables, db.seatAssignments, async () => {
      for (const table of tables) {
        await db.seatAssignments.where("table_id").equals(table.id).delete();
        await db.seatingTables.delete(table.id);
      }
      await db.seatingRooms.delete(id);
    });
    touchPlan(existing.plan_id);
  },

  async getLayout(
    planId: string,
    layoutType: SeatingLayoutType,
    roomId?: string | null,
  ): Promise<{
    tables: SeatingTable[];
    assignments: SeatAssignment[];
    layoutAssignedGuestIds: string[];
  }> {
    await ensureDbReady();
    const [allTables, allAssignments] = await Promise.all([
      db.seatingTables.where("plan_id").equals(planId).toArray(),
      db.seatAssignments.where("plan_id").equals(planId).toArray(),
    ]);

    const layoutTables = allTables
      .map((table) => ({
        ...table,
        layout_type: table.layout_type ?? "reception",
        end_seats: table.end_seats ?? 0,
        rotation: table.rotation ?? 0,
      }))
      .filter((table) => table.layout_type === layoutType)
      .filter(
        (table) =>
          layoutType !== "ceremony" || (table.seats_per_side === 0 && table.end_seats === 0),
      );

    const tables =
      layoutType === "reception" && roomId
        ? layoutTables.filter((table) => table.room_id === roomId)
        : layoutTables;

    const tableIds = new Set(tables.map((table) => table.id));
    const layoutTableIds = new Set(layoutTables.map((table) => table.id));

    const normalizedAssignments = allAssignments.map((assignment) => ({
      ...assignment,
      layout_type: assignment.layout_type ?? "reception",
    }));

    const assignments = normalizedAssignments.filter(
      (assignment) => assignment.layout_type === layoutType && tableIds.has(assignment.table_id),
    );

    const layoutAssignedGuestIds = [
      ...new Set(
        normalizedAssignments
          .filter(
            (assignment) =>
              assignment.layout_type === layoutType && layoutTableIds.has(assignment.table_id),
          )
          .map((assignment) => assignment.guest_id),
      ),
    ];

    return { tables, assignments, layoutAssignedGuestIds };
  },

  async addTable(
    planId: string,
    layoutType: SeatingLayoutType,
    roomId?: string | null,
  ): Promise<SeatingTable> {
    await ensureDbReady();
    const meta = getSeatingLayoutMeta(layoutType);

    if (layoutType === "ceremony") {
      const existing = await db.seatingTables
        .where("plan_id")
        .equals(planId)
        .filter((table) => (table.layout_type ?? "reception") === layoutType)
        .count();

      const record: SeatingTable = {
        id: generateId(),
        plan_id: planId,
        layout_type: layoutType,
        room_id: null,
        label: `${meta.tableLabelPrefix} ${existing + 1}`,
        x: 80 + (existing % 12) * 40,
        y: 80 + Math.floor(existing / 12) * 40,
        width: CEREMONY_SEAT_SIZE,
        height: CEREMONY_SEAT_SIZE,
        rotation: 0,
        seats_per_side: 0,
        end_seats: 0,
      };
      await db.seatingTables.add(record);
      touchPlan(planId);
      return record;
    }

    if (!roomId) {
      throw new Error("Reception tables require a room");
    }

    const existingInRoom = await db.seatingTables
      .where("plan_id")
      .equals(planId)
      .filter(
        (table) =>
          (table.layout_type ?? "reception") === "reception" && table.room_id === roomId,
      )
      .count();

    const seatsPerSide = 4;
    const endSeats = 0;
    const { width, height } = getTableDimensions(seatsPerSide, endSeats);
    const record: SeatingTable = {
      id: generateId(),
      plan_id: planId,
      layout_type: layoutType,
      room_id: roomId,
      label: `${meta.tableLabelPrefix} ${existingInRoom + 1}`,
      x: 120 + existingInRoom * 40,
      y: 120 + existingInRoom * 30,
      width,
      height,
      rotation: 0,
      seats_per_side: seatsPerSide,
      end_seats: endSeats,
    };
    await db.seatingTables.add(record);
    touchPlan(planId);
    return record;
  },

  async updateTable(
    id: string,
    data: Partial<
      Pick<SeatingTable, "label" | "x" | "y" | "width" | "height" | "rotation" | "seats_per_side" | "end_seats">
    >,
  ): Promise<SeatingTable> {
    await ensureDbReady();
    const existing = await db.seatingTables.get(id);
    if (!existing) throw new Error("Table not found");

    const updated: SeatingTable = {
      ...existing,
      ...data,
      end_seats: data.end_seats !== undefined ? data.end_seats : (existing.end_seats ?? 0),
      label: data.label !== undefined ? data.label.trim() : existing.label,
    };

    const seatsChanged =
      updated.seats_per_side !== existing.seats_per_side || updated.end_seats !== (existing.end_seats ?? 0);

    if (seatsChanged) {
      const { width, height } = getTableDimensions(updated.seats_per_side, updated.end_seats);
      updated.width = width;
      updated.height = height;

      const maxSeatIndex = getSeatCount(updated.seats_per_side, updated.end_seats) - 1;
      const stale = await db.seatAssignments
        .where("table_id")
        .equals(id)
        .filter((assignment) => assignment.seat_index > maxSeatIndex)
        .toArray();
      await db.seatAssignments.bulkDelete(stale.map((assignment) => assignment.id));
    }

    await db.seatingTables.put(updated);
    touchPlan(existing.plan_id);
    return updated;
  },

  async deleteTable(id: string): Promise<void> {
    await ensureDbReady();
    const existing = await db.seatingTables.get(id);
    await db.transaction("rw", db.seatingTables, db.seatAssignments, async () => {
      await db.seatAssignments.where("table_id").equals(id).delete();
      await db.seatingTables.delete(id);
    });
    if (existing) touchPlan(existing.plan_id);
  },

  async assignSeat(
    planId: string,
    layoutType: SeatingLayoutType,
    tableId: string,
    seatIndex: number,
    guestId: string | null,
  ): Promise<void> {
    await ensureDbReady();

    await db.transaction("rw", db.seatAssignments, async () => {
      const onTable = await db.seatAssignments.where("table_id").equals(tableId).toArray();
      const existingAtSeat = onTable.find((assignment) => assignment.seat_index === seatIndex);
      const existingForGuest = guestId
        ? await db.seatAssignments
            .where("plan_id")
            .equals(planId)
            .filter(
              (assignment) =>
                assignment.guest_id === guestId &&
                (assignment.layout_type ?? "reception") === layoutType,
            )
            .toArray()
        : [];

      if (existingForGuest.length > 0) {
        await db.seatAssignments.bulkDelete(existingForGuest.map((assignment) => assignment.id));
      }

      if (existingAtSeat) {
        await db.seatAssignments.delete(existingAtSeat.id);
      }

      if (guestId) {
        const record: SeatAssignment = {
          id: generateId(),
          plan_id: planId,
          layout_type: layoutType,
          table_id: tableId,
          seat_index: seatIndex,
          guest_id: guestId,
        };
        await db.seatAssignments.add(record);
      }
    });
    touchPlan(planId);
  },

  async clearGuestAssignments(guestId: string): Promise<void> {
    await ensureDbReady();
    await db.seatAssignments.where("guest_id").equals(guestId).delete();
  },
};

export const menuRepo = {
  async get(planId: string): Promise<{ menu: CateringMenu | null; items: MenuItem[] }> {
    await ensureDbReady();
    const [menu, items] = await Promise.all([
      db.cateringMenus.where("plan_id").equals(planId).first(),
      db.menuItems.where("plan_id").equals(planId).sortBy("sort_order"),
    ]);
    return { menu: menu ?? null, items };
  },

  async updateNotes(planId: string, notes: string): Promise<CateringMenu> {
    await ensureDbReady();
    const existing = await db.cateringMenus.where("plan_id").equals(planId).first();
    const record: CateringMenu = {
      id: existing?.id ?? generateId(),
      plan_id: planId,
      notes: notes.trim() || undefined,
    };
    await db.cateringMenus.put(record);
    touchPlan(planId);
    return record;
  },

  async addItem(
    planId: string,
    data: { course: MenuCourse; name: string; description?: string },
  ): Promise<MenuItem> {
    await ensureDbReady();
    const courseItems = await db.menuItems
      .where("plan_id")
      .equals(planId)
      .filter((item) => item.course === data.course)
      .toArray();
    const maxOrder = courseItems.reduce((max, item) => Math.max(max, item.sort_order), -1);

    const record: MenuItem = {
      id: generateId(),
      plan_id: planId,
      course: data.course,
      name: data.name.trim(),
      description: data.description?.trim() || undefined,
      sort_order: maxOrder + 1,
    };
    await db.menuItems.add(record);
    touchPlan(planId);
    return record;
  },

  async updateItem(
    id: string,
    data: Partial<Pick<MenuItem, "course" | "name" | "description">>,
  ): Promise<MenuItem> {
    await ensureDbReady();
    const existing = await db.menuItems.get(id);
    if (!existing) throw new Error("Menu item not found");

    const updated: MenuItem = {
      ...existing,
      ...data,
      name: data.name !== undefined ? data.name.trim() : existing.name,
      description:
        data.description !== undefined ? data.description.trim() || undefined : existing.description,
    };
    await db.menuItems.put(updated);
    touchPlan(existing.plan_id);
    return updated;
  },

  async deleteItem(id: string): Promise<void> {
    await ensureDbReady();
    const existing = await db.menuItems.get(id);
    await db.menuItems.delete(id);
    if (existing) touchPlan(existing.plan_id);
  },
};

function compareItineraryEvents(a: ItineraryEvent, b: ItineraryEvent): number {
  const startCompare = a.start_time.localeCompare(b.start_time);
  if (startCompare !== 0) return startCompare;
  return a.sort_order - b.sort_order;
}

export const itineraryRepo = {
  async list(planId: string): Promise<ItineraryEvent[]> {
    await ensureDbReady();
    const events = await db.itineraryEvents.where("plan_id").equals(planId).toArray();
    return events.sort(compareItineraryEvents);
  },

  async add(
    planId: string,
    data: { title: string; start_time: string; end_time?: string; notes?: string },
  ): Promise<ItineraryEvent> {
    await ensureDbReady();
    const existing = await db.itineraryEvents.where("plan_id").equals(planId).toArray();
    const maxOrder = existing.reduce((max, event) => Math.max(max, event.sort_order), -1);

    const record: ItineraryEvent = {
      id: generateId(),
      plan_id: planId,
      title: data.title.trim(),
      start_time: data.start_time,
      end_time: data.end_time?.trim() || undefined,
      notes: data.notes?.trim() || undefined,
      sort_order: maxOrder + 1,
    };

    await db.itineraryEvents.add(record);
    touchPlan(planId);
    return record;
  },

  async update(
    id: string,
    data: Partial<Pick<ItineraryEvent, "title" | "start_time" | "end_time" | "notes">>,
  ): Promise<ItineraryEvent> {
    await ensureDbReady();
    const existing = await db.itineraryEvents.get(id);
    if (!existing) throw new Error("Itinerary event not found");

    const updated: ItineraryEvent = {
      ...existing,
      ...data,
      title: data.title !== undefined ? data.title.trim() : existing.title,
      notes: data.notes !== undefined ? data.notes.trim() || undefined : existing.notes,
      end_time: data.end_time !== undefined ? data.end_time.trim() || undefined : existing.end_time,
    };

    await db.itineraryEvents.put(updated);
    touchPlan(existing.plan_id);
    return updated;
  },

  async delete(id: string): Promise<void> {
    await ensureDbReady();
    const existing = await db.itineraryEvents.get(id);
    await db.itineraryEvents.delete(id);
    if (existing) touchPlan(existing.plan_id);
  },
};

export const decorationsRepo = {
  async listItems(planId: string): Promise<DecorationItem[]> {
    await ensureDbReady();
    const items = await db.decorationItems.where("plan_id").equals(planId).toArray();
    return items.sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));
  },

  async listImages(planId: string): Promise<DecorationImage[]> {
    await ensureDbReady();
    const images = await db.decorationImages.where("plan_id").equals(planId).toArray();
    return images.sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));
  },

  async addItem(
    planId: string,
    data: { title: string; parent_id?: string | null },
  ): Promise<DecorationItem> {
    await ensureDbReady();
    const parentId = data.parent_id ?? null;
    const siblings = await db.decorationItems
      .where("plan_id")
      .equals(planId)
      .filter((item) => (item.parent_id ?? null) === parentId)
      .toArray();
    const maxOrder = siblings.reduce((max, item) => Math.max(max, item.sort_order), -1);

    const record: DecorationItem = {
      id: generateId(),
      plan_id: planId,
      parent_id: parentId,
      title: data.title.trim() || "Untitled",
      done: false,
      notes_md: "",
      sort_order: maxOrder + 1,
      created_at: new Date().toISOString(),
    };
    await db.decorationItems.add(record);
    touchPlan(planId);
    return record;
  },

  async updateItem(
    id: string,
    data: Partial<Pick<DecorationItem, "title" | "done" | "notes_md" | "parent_id" | "sort_order">>,
  ): Promise<DecorationItem> {
    await ensureDbReady();
    const existing = await db.decorationItems.get(id);
    if (!existing) throw new Error("Decoration item not found");

    const updated: DecorationItem = {
      ...existing,
      ...data,
      title: data.title !== undefined ? data.title.trim() || "Untitled" : existing.title,
      notes_md: data.notes_md !== undefined ? data.notes_md : existing.notes_md,
    };
    await db.decorationItems.put(updated);
    touchPlan(existing.plan_id);
    return updated;
  },

  async deleteItem(id: string): Promise<void> {
    await ensureDbReady();
    const existing = await db.decorationItems.get(id);
    if (!existing) return;

    const all = await db.decorationItems.where("plan_id").equals(existing.plan_id).toArray();
    const toDelete = new Set<string>();

    const collect = (itemId: string) => {
      toDelete.add(itemId);
      for (const child of all) {
        if ((child.parent_id ?? null) === itemId) collect(child.id);
      }
    };
    collect(id);

    await db.transaction("rw", db.decorationItems, db.decorationImages, async () => {
      for (const itemId of toDelete) {
        await db.decorationImages.where("item_id").equals(itemId).delete();
        await db.decorationItems.delete(itemId);
      }
    });
    touchPlan(existing.plan_id);
  },

  async addImage(
    planId: string,
    itemId: string,
    data: { data_url: string; caption?: string },
  ): Promise<DecorationImage> {
    await ensureDbReady();
    const existing = await db.decorationImages.where("item_id").equals(itemId).toArray();
    const maxOrder = existing.reduce((max, image) => Math.max(max, image.sort_order), -1);

    const record: DecorationImage = {
      id: generateId(),
      plan_id: planId,
      item_id: itemId,
      data_url: data.data_url,
      caption: data.caption?.trim() || undefined,
      sort_order: maxOrder + 1,
      created_at: new Date().toISOString(),
    };
    await db.decorationImages.add(record);
    touchPlan(planId);
    return record;
  },

  async updateImage(
    id: string,
    data: Partial<Pick<DecorationImage, "caption">>,
  ): Promise<DecorationImage> {
    await ensureDbReady();
    const existing = await db.decorationImages.get(id);
    if (!existing) throw new Error("Image not found");
    const updated: DecorationImage = {
      ...existing,
      caption: data.caption !== undefined ? data.caption.trim() || undefined : existing.caption,
    };
    await db.decorationImages.put(updated);
    touchPlan(existing.plan_id);
    return updated;
  },

  async deleteImage(id: string): Promise<void> {
    await ensureDbReady();
    const existing = await db.decorationImages.get(id);
    await db.decorationImages.delete(id);
    if (existing) touchPlan(existing.plan_id);
  },
};

export async function updateOnboardingStep(step: OnboardingStep): Promise<WeddingPlan> {
  return planRepo.updateMeta({ onboarding_step: step });
}
