import { db, ensureDbReady } from "./db/index";
import { generateId } from "./helpers";
import type {
  Bridesmaid,
  Budget,
  BudgetLineItem,
  CateringMenu,
  Guest,
  MenuItem,
  SeatAssignment,
  SeatingRoom,
  SeatingTable,
  VenuePreference,
  WeddingDate,
  WeddingPlan,
  WeddingTask,
  ItineraryEvent,
  DecorationItem,
  DecorationImage,
} from "./types";

export const SNAPSHOT_VERSION = 1;

export interface PlanSnapshotV1 {
  snapshotVersion: typeof SNAPSHOT_VERSION;
  exportedAt: string;
  planId: string;
  plan: WeddingPlan;
  weddingDate: WeddingDate | null;
  budget: Budget | null;
  budgetLineItems: BudgetLineItem[];
  guests: Guest[];
  venue: VenuePreference | null;
  tasks: WeddingTask[];
  bridesmaids: Bridesmaid[];
  seatingRooms?: SeatingRoom[];
  seatingTables: SeatingTable[];
  seatAssignments: SeatAssignment[];
  cateringMenu: CateringMenu | null;
  menuItems: MenuItem[];
  itineraryEvents: ItineraryEvent[];
  decorationItems?: DecorationItem[];
  decorationImages?: DecorationImage[];
}

export type ImportMode = "replace" | "merge";

function isPlanSnapshotV1(value: unknown): value is PlanSnapshotV1 {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return record.snapshotVersion === SNAPSHOT_VERSION && typeof record.planId === "string";
}

/** Older backups may lack seatingRooms — synthesize a Main room for orphan reception tables. */
function withNormalizedSeatingRooms(snapshot: PlanSnapshotV1): PlanSnapshotV1 {
  const existingRooms = snapshot.seatingRooms ?? [];
  if (existingRooms.length > 0) {
    return { ...snapshot, seatingRooms: existingRooms };
  }

  const receptionTables = snapshot.seatingTables.filter(
    (table) => (table.layout_type ?? "reception") === "reception",
  );
  if (receptionTables.length === 0) {
    return { ...snapshot, seatingRooms: [] };
  }

  const roomId = generateId();
  const room: SeatingRoom = {
    id: roomId,
    plan_id: snapshot.planId,
    layout_type: "reception",
    name: "Main room",
    sort_order: 0,
  };

  return {
    ...snapshot,
    seatingRooms: [room],
    seatingTables: snapshot.seatingTables.map((table) =>
      (table.layout_type ?? "reception") === "reception" && !table.room_id
        ? { ...table, room_id: roomId }
        : table,
    ),
  };
}

export async function exportPlanSnapshot(planId: string): Promise<PlanSnapshotV1> {
  await ensureDbReady();

  const plan = await db.plans.get(planId);
  if (!plan) throw new Error("Plan not found");

  const [
    weddingDate,
    budget,
    budgetLineItems,
    guests,
    venue,
    tasks,
    bridesmaids,
    seatingRooms,
    seatingTables,
    seatAssignments,
    cateringMenu,
    menuItems,
    itineraryEvents,
    decorationItems,
    decorationImages,
  ] = await Promise.all([
    db.weddingDates.where("plan_id").equals(planId).first(),
    db.budgets.where("plan_id").equals(planId).first(),
    db.budgetLineItems.where("plan_id").equals(planId).sortBy("sort_order"),
    db.guests.where("plan_id").equals(planId).toArray(),
    db.venuePreferences.where("plan_id").equals(planId).first(),
    db.tasks.where("plan_id").equals(planId).sortBy("sort_order"),
    db.bridesmaids.where("plan_id").equals(planId).sortBy("sort_order"),
    db.seatingRooms.where("plan_id").equals(planId).sortBy("sort_order"),
    db.seatingTables.where("plan_id").equals(planId).toArray(),
    db.seatAssignments.where("plan_id").equals(planId).toArray(),
    db.cateringMenus.where("plan_id").equals(planId).first(),
    db.menuItems.where("plan_id").equals(planId).sortBy("sort_order"),
    db.itineraryEvents.where("plan_id").equals(planId).sortBy("sort_order"),
    db.decorationItems.where("plan_id").equals(planId).toArray(),
    db.decorationImages.where("plan_id").equals(planId).toArray(),
  ]);

  return {
    snapshotVersion: SNAPSHOT_VERSION,
    exportedAt: new Date().toISOString(),
    planId,
    plan,
    weddingDate: weddingDate ?? null,
    budget: budget ?? null,
    budgetLineItems,
    guests,
    venue: venue ?? null,
    tasks,
    bridesmaids,
    seatingRooms,
    seatingTables,
    seatAssignments,
    cateringMenu: cateringMenu ?? null,
    menuItems,
    itineraryEvents,
    decorationItems,
    decorationImages,
  };
}

export function parsePlanSnapshot(json: string): PlanSnapshotV1 {
  const parsed: unknown = JSON.parse(json);
  if (!isPlanSnapshotV1(parsed)) {
    throw new Error("Invalid backup file format");
  }
  return withNormalizedSeatingRooms(parsed);
}

export function downloadPlanSnapshot(snapshot: PlanSnapshotV1, filename?: string): void {
  const name =
    filename ??
    `wedding-plan-backup-${snapshot.plan.bride_name ?? "plan"}-${new Date().toISOString().slice(0, 10)}.json`;
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name.replace(/[^\w.-]+/g, "-");
  link.click();
  URL.revokeObjectURL(url);
}

async function clearAllTables(): Promise<void> {
  await db.transaction(
    "rw",
    [
      db.plans,
      db.weddingDates,
      db.budgets,
      db.budgetLineItems,
      db.guests,
      db.venuePreferences,
      db.tasks,
      db.bridesmaids,
      db.seatingRooms,
      db.seatingTables,
      db.seatAssignments,
      db.cateringMenus,
      db.menuItems,
      db.itineraryEvents,
      db.decorationItems,
      db.decorationImages,
    ],
    async () => {
      await Promise.all([
        db.plans.clear(),
        db.weddingDates.clear(),
        db.budgets.clear(),
        db.budgetLineItems.clear(),
        db.guests.clear(),
        db.venuePreferences.clear(),
        db.tasks.clear(),
        db.bridesmaids.clear(),
        db.seatingRooms.clear(),
        db.seatingTables.clear(),
        db.seatAssignments.clear(),
        db.cateringMenus.clear(),
        db.menuItems.clear(),
        db.itineraryEvents.clear(),
        db.decorationItems.clear(),
        db.decorationImages.clear(),
      ]);
    },
  );
}

async function writeSnapshot(snapshot: PlanSnapshotV1): Promise<string> {
  const normalized = withNormalizedSeatingRooms(snapshot);

  await db.transaction(
    "rw",
    [
      db.plans,
      db.weddingDates,
      db.budgets,
      db.budgetLineItems,
      db.guests,
      db.venuePreferences,
      db.tasks,
      db.bridesmaids,
      db.seatingRooms,
      db.seatingTables,
      db.seatAssignments,
      db.cateringMenus,
      db.menuItems,
      db.itineraryEvents,
      db.decorationItems,
      db.decorationImages,
    ],
    async () => {
      await db.plans.put(normalized.plan);
      if (normalized.weddingDate) await db.weddingDates.put(normalized.weddingDate);
      if (normalized.budget) await db.budgets.put(normalized.budget);
      if (normalized.budgetLineItems.length) await db.budgetLineItems.bulkPut(normalized.budgetLineItems);
      if (normalized.guests.length) await db.guests.bulkPut(normalized.guests);
      if (normalized.venue) await db.venuePreferences.put(normalized.venue);
      if (normalized.tasks.length) await db.tasks.bulkPut(normalized.tasks);
      if (normalized.bridesmaids.length) await db.bridesmaids.bulkPut(normalized.bridesmaids);
      if (normalized.seatingRooms?.length) await db.seatingRooms.bulkPut(normalized.seatingRooms);
      if (normalized.seatingTables.length) await db.seatingTables.bulkPut(normalized.seatingTables);
      if (normalized.seatAssignments.length) await db.seatAssignments.bulkPut(normalized.seatAssignments);
      if (normalized.cateringMenu) await db.cateringMenus.put(normalized.cateringMenu);
      if (normalized.menuItems.length) await db.menuItems.bulkPut(normalized.menuItems);
      if (normalized.itineraryEvents?.length) await db.itineraryEvents.bulkPut(normalized.itineraryEvents);
      if (normalized.decorationItems?.length) await db.decorationItems.bulkPut(normalized.decorationItems);
      if (normalized.decorationImages?.length) await db.decorationImages.bulkPut(normalized.decorationImages);
    },
  );

  return normalized.plan.id;
}

export async function importPlanSnapshot(snapshot: PlanSnapshotV1, mode: ImportMode = "replace"): Promise<string> {
  await ensureDbReady();

  if (mode === "replace") {
    await clearAllTables();
    return writeSnapshot(snapshot);
  }

  // merge: upsert all records by id (keeps unrelated plans if any — unlikely with single-plan app)
  return writeSnapshot(snapshot);
}
