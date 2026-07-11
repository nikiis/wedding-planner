import Dexie, { type EntityTable } from "dexie";
import { generateId } from "../helpers";
import { CEREMONY_SEAT_RADIUS, CEREMONY_SEAT_SIZE, getSeatPositions } from "../seatingLayout";
import { normalizeVenue } from "../venueHelpers";
import type {
  Budget,
  BudgetLineItem,
  Bridesmaid,
  CateringMenu,
  Guest,
  MenuItem,
  ItineraryEvent,
  SeatAssignment,
  SeatingLayoutType,
  SeatingRoom,
  SeatingTable,
  VenuePreference,
  WeddingDate,
  WeddingPlan,
  WeddingTask,
  DecorationItem,
  DecorationImage,
} from "../types";

export class WeddingPlannerDB extends Dexie {
  plans!: EntityTable<WeddingPlan, "id">;
  weddingDates!: EntityTable<WeddingDate, "id">;
  budgets!: EntityTable<Budget, "id">;
  budgetLineItems!: EntityTable<BudgetLineItem, "id">;
  guests!: EntityTable<Guest, "id">;
  venuePreferences!: EntityTable<VenuePreference, "id">;
  tasks!: EntityTable<WeddingTask, "id">;
  bridesmaids!: EntityTable<Bridesmaid, "id">;
  seatingRooms!: EntityTable<SeatingRoom, "id">;
  seatingTables!: EntityTable<SeatingTable, "id">;
  seatAssignments!: EntityTable<SeatAssignment, "id">;
  cateringMenus!: EntityTable<CateringMenu, "id">;
  menuItems!: EntityTable<MenuItem, "id">;
  itineraryEvents!: EntityTable<ItineraryEvent, "id">;
  decorationItems!: EntityTable<DecorationItem, "id">;
  decorationImages!: EntityTable<DecorationImage, "id">;

  constructor() {
    super("WeddingPlannerDB");

    this.version(1).stores({
      plans: "id",
      weddingDates: "id, plan_id",
      budgets: "id, plan_id",
      categories: "id, slug, sort_order",
      mustHaves: "id, plan_id, category_id",
      guests: "id, plan_id, name",
      venuePreferences: "id, plan_id",
    });

    this.version(2).stores({
      plans: "id",
      weddingDates: "id, plan_id",
      budgets: "id, plan_id",
      budgetLineItems: "id, plan_id, sort_order",
      categories: "id, slug, sort_order",
      mustHaves: "id, plan_id, category_id",
      guests: "id, plan_id, name",
      venuePreferences: "id, plan_id",
    });

    this.version(3)
      .stores({
        plans: "id",
        weddingDates: "id, plan_id",
        budgets: "id, plan_id",
        budgetLineItems: "id, plan_id, sort_order",
        guests: "id, plan_id, name",
        venuePreferences: "id, plan_id",
      })
      .upgrade(async (tx) => {
        const plans = await tx.table("plans").toArray();
        for (const plan of plans) {
          if (plan.onboarding_step === "6") {
            await tx.table("plans").update(plan.id, { onboarding_step: "5" });
          } else if (plan.onboarding_step === "5") {
            await tx.table("plans").update(plan.id, { onboarding_step: "4" });
          }
        }
      });

    this.version(4).stores({
      plans: "id",
      weddingDates: "id, plan_id",
      budgets: "id, plan_id",
      budgetLineItems: "id, plan_id, sort_order",
      guests: "id, plan_id, name",
      venuePreferences: "id, plan_id",
      tasks: "id, plan_id, status, sort_order",
    });

    this.version(5).stores({
      plans: "id",
      weddingDates: "id, plan_id",
      budgets: "id, plan_id",
      budgetLineItems: "id, plan_id, sort_order",
      guests: "id, plan_id, name",
      venuePreferences: "id, plan_id",
      tasks: "id, plan_id, status, sort_order",
      bridesmaids: "id, plan_id, guest_id, sort_order",
    });

    this.version(6).stores({
      plans: "id",
      weddingDates: "id, plan_id",
      budgets: "id, plan_id",
      budgetLineItems: "id, plan_id, sort_order",
      guests: "id, plan_id, name",
      venuePreferences: "id, plan_id",
      tasks: "id, plan_id, status, sort_order",
      bridesmaids: "id, plan_id, guest_id, sort_order",
      seatingTables: "id, plan_id",
      seatAssignments: "id, plan_id, table_id, guest_id",
    });

    this.version(7)
      .stores({
        plans: "id",
        weddingDates: "id, plan_id",
        budgets: "id, plan_id",
        budgetLineItems: "id, plan_id, sort_order",
        guests: "id, plan_id, name",
        venuePreferences: "id, plan_id",
        tasks: "id, plan_id, status, sort_order",
        bridesmaids: "id, plan_id, guest_id, sort_order",
        seatingTables: "id, plan_id, layout_type",
        seatAssignments: "id, plan_id, table_id, guest_id, layout_type",
      })
      .upgrade(async (tx) => {
        const tables = await tx.table("seatingTables").toArray();
        for (const table of tables) {
          if (!table.layout_type) {
            await tx.table("seatingTables").update(table.id, { layout_type: "reception" });
          }
        }

        const assignments = await tx.table("seatAssignments").toArray();
        for (const assignment of assignments) {
          if (!assignment.layout_type) {
            await tx.table("seatAssignments").update(assignment.id, { layout_type: "reception" });
          }
        }
      });

    this.version(8)
      .stores({
        plans: "id",
        weddingDates: "id, plan_id",
        budgets: "id, plan_id",
        budgetLineItems: "id, plan_id, sort_order",
        guests: "id, plan_id, name",
        venuePreferences: "id, plan_id",
        tasks: "id, plan_id, status, sort_order",
        bridesmaids: "id, plan_id, guest_id, sort_order",
        seatingTables: "id, plan_id, layout_type",
        seatAssignments: "id, plan_id, table_id, guest_id, layout_type",
      })
      .upgrade(async (tx) => {
        const tables = await tx.table("seatingTables").toArray();
        const assignments = await tx.table("seatAssignments").toArray();

        for (const table of tables) {
          if (table.layout_type !== "ceremony") continue;
          if (table.seats_per_side === 0 && (table.end_seats ?? 0) === 0) continue;

          const positions = getSeatPositions(
            table.width,
            table.height,
            table.seats_per_side,
            table.end_seats ?? 0,
          );
          const tableAssignments = assignments.filter((assignment) => assignment.table_id === table.id);

          for (const position of positions) {
            const seatId = generateId();
            await tx.table("seatingTables").add({
              id: seatId,
              plan_id: table.plan_id,
              layout_type: "ceremony",
              label: `${table.label} · ${position.index + 1}`,
              x: table.x + position.x - CEREMONY_SEAT_RADIUS,
              y: table.y + position.y - CEREMONY_SEAT_RADIUS,
              width: CEREMONY_SEAT_SIZE,
              height: CEREMONY_SEAT_SIZE,
              rotation: 0,
              seats_per_side: 0,
              end_seats: 0,
            });

            const assignment = tableAssignments.find((item) => item.seat_index === position.index);
            if (assignment) {
              await tx.table("seatAssignments").add({
                id: generateId(),
                plan_id: table.plan_id,
                layout_type: "ceremony",
                table_id: seatId,
                seat_index: 0,
                guest_id: assignment.guest_id,
              });
            }
          }

          await tx.table("seatAssignments").where("table_id").equals(table.id).delete();
          await tx.table("seatingTables").delete(table.id);
        }
      });

    this.version(9)
      .stores({
        plans: "id",
        weddingDates: "id, plan_id",
        budgets: "id, plan_id",
        budgetLineItems: "id, plan_id, sort_order",
        guests: "id, plan_id, name",
        venuePreferences: "id, plan_id",
        tasks: "id, plan_id, status, sort_order",
        bridesmaids: "id, plan_id, guest_id, sort_order",
        seatingTables: "id, plan_id, layout_type",
        seatAssignments: "id, plan_id, table_id, guest_id, layout_type",
      })
      .upgrade(async (tx) => {
        const venues = await tx.table("venuePreferences").toArray();
        for (const venue of venues) {
          if (venue.name !== undefined) continue;

          const addressParts = [venue.city, venue.region, venue.country].filter(Boolean);
          await tx.table("venuePreferences").update(venue.id, {
            name: venue.city?.trim() || "Venue",
            address: addressParts.join(", "),
            postcode: "",
            city: undefined,
            country: undefined,
            region: undefined,
            radius_miles: undefined,
            notes: undefined,
          });
        }
      });

    this.version(10)
      .stores({
        plans: "id",
        weddingDates: "id, plan_id",
        budgets: "id, plan_id",
        budgetLineItems: "id, plan_id, sort_order",
        guests: "id, plan_id, name",
        venuePreferences: "id, plan_id",
        tasks: "id, plan_id, status, sort_order",
        bridesmaids: "id, plan_id, guest_id, sort_order",
        seatingTables: "id, plan_id, layout_type",
        seatAssignments: "id, plan_id, table_id, guest_id, layout_type",
      })
      .upgrade(async (tx) => {
        const venues = await tx.table("venuePreferences").toArray();
        for (const venue of venues) {
          const normalized = normalizeVenue(venue);
          await tx.table("venuePreferences").put({
            id: venue.id,
            plan_id: venue.plan_id,
            name: normalized.name,
            address: normalized.address,
            postcode: normalized.postcode,
          });
        }
      });

    this.version(11).stores({
      plans: "id",
      weddingDates: "id, plan_id",
      budgets: "id, plan_id",
      budgetLineItems: "id, plan_id, sort_order",
      guests: "id, plan_id, name",
      venuePreferences: "id, plan_id",
      tasks: "id, plan_id, status, sort_order",
      bridesmaids: "id, plan_id, guest_id, sort_order",
      seatingTables: "id, plan_id, layout_type",
      seatAssignments: "id, plan_id, table_id, guest_id, layout_type",
      cateringMenus: "id, plan_id",
      menuItems: "id, plan_id, course, sort_order",
    });

    this.version(12)
      .stores({
        plans: "id",
        weddingDates: "id, plan_id",
        budgets: "id, plan_id",
        budgetLineItems: "id, plan_id, sort_order",
        guests: "id, plan_id, name",
        venuePreferences: "id, plan_id",
        tasks: "id, plan_id, status, sort_order",
        bridesmaids: "id, plan_id, guest_id, sort_order",
        seatingTables: "id, plan_id, layout_type",
        seatAssignments: "id, plan_id, table_id, guest_id, layout_type",
        cateringMenus: "id, plan_id",
        menuItems: "id, plan_id, course, sort_order",
      })
      .upgrade(async (tx) => {
        const items = await tx.table("budgetLineItems").toArray();
        for (const item of items) {
          if (item.paid === undefined) {
            await tx.table("budgetLineItems").update(item.id, { paid: false });
          }
        }
      });

    this.version(13).stores({
      plans: "id",
      weddingDates: "id, plan_id",
      budgets: "id, plan_id",
      budgetLineItems: "id, plan_id, sort_order",
      guests: "id, plan_id, name",
      venuePreferences: "id, plan_id",
      tasks: "id, plan_id, status, sort_order",
      bridesmaids: "id, plan_id, guest_id, sort_order",
      seatingTables: "id, plan_id, layout_type",
      seatAssignments: "id, plan_id, table_id, guest_id, layout_type",
      cateringMenus: "id, plan_id",
      menuItems: "id, plan_id, course, sort_order",
      itineraryEvents: "id, plan_id, start_time, sort_order",
    });

    this.version(14)
      .stores({
        plans: "id",
        weddingDates: "id, plan_id",
        budgets: "id, plan_id",
        budgetLineItems: "id, plan_id, sort_order",
        guests: "id, plan_id, name",
        venuePreferences: "id, plan_id",
        tasks: "id, plan_id, status, sort_order",
        bridesmaids: "id, plan_id, guest_id, sort_order",
        seatingRooms: "id, plan_id, layout_type, sort_order",
        seatingTables: "id, plan_id, layout_type, room_id",
        seatAssignments: "id, plan_id, table_id, guest_id, layout_type",
        cateringMenus: "id, plan_id",
        menuItems: "id, plan_id, course, sort_order",
        itineraryEvents: "id, plan_id, start_time, sort_order",
      })
      .upgrade(async (tx) => {
        const plans = await tx.table("plans").toArray();
        const tables = await tx.table("seatingTables").toArray();
        const roomsTable = tx.table("seatingRooms");

        for (const plan of plans) {
          const receptionTables = tables.filter(
            (table) => (table.layout_type ?? "reception") === "reception",
          );
          const planReception = receptionTables.filter((table) => table.plan_id === plan.id);
          if (planReception.length === 0) continue;

          const roomId = generateId();
          await roomsTable.add({
            id: roomId,
            plan_id: plan.id,
            layout_type: "reception",
            name: "Main room",
            sort_order: 0,
          });

          for (const table of planReception) {
            if (table.room_id) continue;
            await tx.table("seatingTables").update(table.id, { room_id: roomId });
          }
        }
      });

    this.version(15).stores({
      plans: "id",
      weddingDates: "id, plan_id",
      budgets: "id, plan_id",
      budgetLineItems: "id, plan_id, sort_order",
      guests: "id, plan_id, name",
      venuePreferences: "id, plan_id",
      tasks: "id, plan_id, status, sort_order",
      bridesmaids: "id, plan_id, guest_id, sort_order",
      seatingRooms: "id, plan_id, layout_type, sort_order",
      seatingTables: "id, plan_id, layout_type, room_id",
      seatAssignments: "id, plan_id, table_id, guest_id, layout_type",
      cateringMenus: "id, plan_id",
      menuItems: "id, plan_id, course, sort_order",
      itineraryEvents: "id, plan_id, start_time, sort_order",
      decorationItems: "id, plan_id, parent_id, sort_order",
      decorationImages: "id, plan_id, item_id, sort_order",
    });
  }
}

export const db = new WeddingPlannerDB();

export async function ensureDbReady(): Promise<void> {
  if (typeof window === "undefined") return;
  await db.open();
}
