export type OnboardingStep = "welcome" | "1" | "2" | "3" | "4" | "5" | "review" | "complete";

export type DateType = "exact" | "range" | "season";
export type Season = "spring" | "summer" | "fall" | "winter";
export type GuestSide = "partner_a" | "partner_b" | "both" | "unspecified";
export type RsvpStatus = "pending" | "accepted" | "declined";
export type GuestAttendance = "full_day" | "evening_only";
export type TaskStatus = "todo" | "in_progress" | "done";
export type SeatingLayoutType = "reception" | "ceremony";
export type MenuCourse = "canapes" | "starter" | "main" | "side" | "dessert" | "evening" | "other";

export interface WeddingPlan {
  id: string;
  title: string;
  bride_name?: string;
  groom_name?: string;
  onboarding_step: OnboardingStep;
  created_at: string;
  updated_at: string;
}

export interface WeddingDate {
  id: string;
  plan_id: string;
  date_type: DateType;
  exact_date?: string;
  range_start?: string;
  range_end?: string;
  season?: Season;
  year?: number;
}

export interface Budget {
  id: string;
  plan_id: string;
  total_cents: number;
  currency: string;
}

export interface BudgetLineItem {
  id: string;
  plan_id: string;
  label: string;
  amount_cents: number;
  sort_order: number;
  paid: boolean;
}

export interface Guest {
  id: string;
  plan_id: string;
  name: string;
  email?: string;
  telephone?: string | null;
  group_label?: string;
  side: GuestSide;
  address_house_number?: string;
  address_street?: string;
  address_line2?: string;
  address_city?: string;
  address_region?: string;
  address_postcode?: string;
  address_country?: string;
  rsvp_status: RsvpStatus;
  attendance: GuestAttendance;
  has_dietary_requirements: boolean;
  dietary_requirements?: string;
}

export interface Bridesmaid {
  id: string;
  plan_id: string;
  guest_id: string;
  role?: string;
  notes?: string;
  sort_order: number;
}

export interface BridesmaidWithGuest extends Bridesmaid {
  guest: Guest;
}

export interface VenuePreference {
  id: string;
  plan_id: string;
  name: string;
  address: string;
  postcode: string;
}

export interface CateringMenu {
  id: string;
  plan_id: string;
  notes?: string;
}

export interface MenuItem {
  id: string;
  plan_id: string;
  course: MenuCourse;
  name: string;
  description?: string;
  sort_order: number;
}

export interface WeddingTask {
  id: string;
  plan_id: string;
  title: string;
  status: TaskStatus;
  assignee?: string;
  sort_order: number;
  created_at: string;
}

export interface ItineraryEvent {
  id: string;
  plan_id: string;
  title: string;
  start_time: string;
  end_time?: string;
  notes?: string;
  sort_order: number;
}

/** Named floor plan under reception (e.g. Main room, Barn). Ceremony does not use rooms. */
export interface SeatingRoom {
  id: string;
  plan_id: string;
  layout_type: "reception";
  name: string;
  sort_order: number;
}

export interface SeatingTable {
  id: string;
  plan_id: string;
  layout_type: SeatingLayoutType;
  /** Required for reception tables; null/undefined for ceremony seats. */
  room_id?: string | null;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  seats_per_side: number;
  end_seats: number;
}

export interface SeatAssignment {
  id: string;
  plan_id: string;
  layout_type: SeatingLayoutType;
  table_id: string;
  seat_index: number;
  guest_id: string;
}

export interface SeatingLayout {
  tables: SeatingTable[];
  assignments: SeatAssignment[];
}

/** Nested decoration to-do item (tree via parent_id). */
export interface DecorationItem {
  id: string;
  plan_id: string;
  parent_id: string | null;
  title: string;
  done: boolean;
  /** Markdown notes for this item. */
  notes_md: string;
  sort_order: number;
  created_at: string;
}

/** Photo attached to a decoration item (stored as compressed data URL). */
export interface DecorationImage {
  id: string;
  plan_id: string;
  item_id: string;
  data_url: string;
  caption?: string;
  sort_order: number;
  created_at: string;
}

export interface DateRangeResult {
  start: string | null;
  end: string | null;
  displayLabel: string;
}
