import { db, ensureDbReady } from "./db/index";
import type {
  Bridesmaid,
  Budget,
  BudgetLineItem,
  CateringMenu,
  Guest,
  MenuItem,
  SeatAssignment,
  SeatingTable,
  VenuePreference,
  WeddingDate,
  WeddingPlan,
  WeddingTask,
  ItineraryEvent,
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
  seatingTables: SeatingTable[];
  seatAssignments: SeatAssignment[];
  cateringMenu: CateringMenu | null;
  menuItems: MenuItem[];
  itineraryEvents: ItineraryEvent[];
}

export type ImportMode = "replace" | "merge";

function isPlanSnapshotV1(value: unknown): value is PlanSnapshotV1 {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return record.snapshotVersion === SNAPSHOT_VERSION && typeof record.planId === "string";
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
    seatingTables,
    seatAssignments,
    cateringMenu,
    menuItems,
    itineraryEvents,
  ] = await Promise.all([
    db.weddingDates.where("plan_id").equals(planId).first(),
    db.budgets.where("plan_id").equals(planId).first(),
    db.budgetLineItems.where("plan_id").equals(planId).sortBy("sort_order"),
    db.guests.where("plan_id").equals(planId).toArray(),
    db.venuePreferences.where("plan_id").equals(planId).first(),
    db.tasks.where("plan_id").equals(planId).sortBy("sort_order"),
    db.bridesmaids.where("plan_id").equals(planId).sortBy("sort_order"),
    db.seatingTables.where("plan_id").equals(planId).toArray(),
    db.seatAssignments.where("plan_id").equals(planId).toArray(),
    db.cateringMenus.where("plan_id").equals(planId).first(),
    db.menuItems.where("plan_id").equals(planId).sortBy("sort_order"),
    db.itineraryEvents.where("plan_id").equals(planId).sortBy("sort_order"),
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
    seatingTables,
    seatAssignments,
    cateringMenu: cateringMenu ?? null,
    menuItems,
    itineraryEvents,
  };
}

export function parsePlanSnapshot(json: string): PlanSnapshotV1 {
  const parsed: unknown = JSON.parse(json);
  if (!isPlanSnapshotV1(parsed)) {
    throw new Error("Invalid backup file format");
  }
  return parsed;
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
      db.seatingTables,
      db.seatAssignments,
      db.cateringMenus,
      db.menuItems,
      db.itineraryEvents,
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
        db.seatingTables.clear(),
        db.seatAssignments.clear(),
        db.cateringMenus.clear(),
        db.menuItems.clear(),
        db.itineraryEvents.clear(),
      ]);
    },
  );
}

async function writeSnapshot(snapshot: PlanSnapshotV1): Promise<string> {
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
      db.seatingTables,
      db.seatAssignments,
      db.cateringMenus,
      db.menuItems,
      db.itineraryEvents,
    ],
    async () => {
      await db.plans.put(snapshot.plan);
      if (snapshot.weddingDate) await db.weddingDates.put(snapshot.weddingDate);
      if (snapshot.budget) await db.budgets.put(snapshot.budget);
      if (snapshot.budgetLineItems.length) await db.budgetLineItems.bulkPut(snapshot.budgetLineItems);
      if (snapshot.guests.length) await db.guests.bulkPut(snapshot.guests);
      if (snapshot.venue) await db.venuePreferences.put(snapshot.venue);
      if (snapshot.tasks.length) await db.tasks.bulkPut(snapshot.tasks);
      if (snapshot.bridesmaids.length) await db.bridesmaids.bulkPut(snapshot.bridesmaids);
      if (snapshot.seatingTables.length) await db.seatingTables.bulkPut(snapshot.seatingTables);
      if (snapshot.seatAssignments.length) await db.seatAssignments.bulkPut(snapshot.seatAssignments);
      if (snapshot.cateringMenu) await db.cateringMenus.put(snapshot.cateringMenu);
      if (snapshot.menuItems.length) await db.menuItems.bulkPut(snapshot.menuItems);
      if (snapshot.itineraryEvents?.length) await db.itineraryEvents.bulkPut(snapshot.itineraryEvents);
    },
  );

  return snapshot.plan.id;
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
