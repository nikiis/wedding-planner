import type { Budget, BudgetLineItem, DateRangeResult, Guest, VenuePreference, WeddingDate, WeddingPlan } from "./types";

const SEASON_LABELS: Record<string, string> = {
  spring: "Spring",
  summer: "Summer",
  fall: "Fall",
  winter: "Winter",
};

export function isValidDateRange(start: string, end: string): boolean {
  if (!start || !end) return false;
  return new Date(end).getTime() >= new Date(start).getTime();
}

export function resolveTargetDateRange(date: WeddingDate | null | undefined): DateRangeResult {
  if (!date) {
    return { start: null, end: null, displayLabel: "No date set" };
  }

  if (date.date_type === "exact" && date.exact_date) {
    const formatted = new Date(date.exact_date + "T12:00:00").toLocaleDateString(undefined, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    return { start: date.exact_date, end: date.exact_date, displayLabel: formatted };
  }

  if (date.date_type === "range" && date.range_start && date.range_end) {
    const start = new Date(date.range_start).toLocaleDateString();
    const end = new Date(date.range_end).toLocaleDateString();
    return {
      start: date.range_start,
      end: date.range_end,
      displayLabel: `${start} – ${end}`,
    };
  }

  if (date.date_type === "season" && date.season && date.year) {
    const label = `${SEASON_LABELS[date.season] ?? date.season} ${date.year}`;
    return { start: null, end: null, displayLabel: label };
  }

  return { start: null, end: null, displayLabel: "No date set" };
}

export function formatBudget(budget: Budget | null | undefined): string {
  if (!budget || budget.total_cents <= 0) return "No budget set";
  return formatCurrency(budget.total_cents, budget.currency || "USD");
}

export function formatCurrency(cents: number, currency = "USD"): string {
  const amount = cents / 100;
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function getCurrencySymbol(currency: string): string {
  const part = new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
  })
    .formatToParts(0)
    .find((segment) => segment.type === "currency");

  return part?.value ?? currency;
}

function formatCompactAmount(amount: number): string {
  const abs = Math.abs(amount);

  if (abs < 1000) {
    return String(Math.round(abs));
  }

  if (abs < 1_000_000) {
    const thousands = abs / 1000;
    if (thousands >= 10) return `${Math.round(thousands)}K`;
    const rounded = Math.round(thousands * 10) / 10;
    return `${rounded}K`;
  }

  const millions = abs / 1_000_000;
  if (millions >= 10) return `${Math.round(millions)}M`;
  const rounded = Math.round(millions * 10) / 10;
  return `${rounded}M`;
}

export function formatCurrencyCompact(cents: number, currency = "USD"): string {
  const amount = cents / 100;
  const symbol = getCurrencySymbol(currency);
  const sign = amount < 0 ? "-" : "";
  return `${sign}${symbol}${formatCompactAmount(amount)}`;
}

export function sumBudgetLineItems(lineItems: BudgetLineItem[]): number {
  return lineItems.reduce((total, item) => total + item.amount_cents, 0);
}

export function sumPaidBudgetLineItems(lineItems: BudgetLineItem[]): number {
  return lineItems.reduce((total, item) => total + (item.paid ? item.amount_cents : 0), 0);
}

export function sumOutstandingBudgetLineItems(lineItems: BudgetLineItem[]): number {
  return lineItems.reduce((total, item) => total + (!item.paid ? item.amount_cents : 0), 0);
}

export function formatBudgetSummary(
  budget: Budget | null | undefined,
  lineItems: BudgetLineItem[] = [],
): string {
  if (!budget || budget.total_cents <= 0) return "No budget set";

  const totalLabel = formatCurrency(budget.total_cents, budget.currency);
  const allocated = sumBudgetLineItems(lineItems);

  if (allocated <= 0) return totalLabel;

  const outstanding = sumOutstandingBudgetLineItems(lineItems);
  const outstandingLabel = formatCurrency(outstanding, budget.currency);

  if (outstanding <= 0) {
    return `${totalLabel} · fully paid`;
  }

  return `${totalLabel} · ${outstandingLabel} outstanding`;
}

export function formatVenue(venue: VenuePreference | null | undefined): string {
  if (!venue?.name) return "No venue set";
  if (venue.postcode) return `${venue.name}, ${venue.postcode}`;
  return venue.name;
}

export function formatGuestSide(
  side: Guest["side"],
  labels?: { partnerA: string; partnerB: string },
): string {
  const partnerA = labels?.partnerA ?? "Partner A";
  const partnerB = labels?.partnerB ?? "Partner B";
  const labelMap: Record<Guest["side"], string> = {
    partner_a: partnerA,
    partner_b: partnerB,
    both: `${partnerA} & ${partnerB}`,
    unspecified: "Unspecified",
  };
  return labelMap[side];
}

export function getPartnerLabels(plan?: Pick<WeddingPlan, "bride_name" | "groom_name">) {
  return {
    partnerA: plan?.bride_name?.trim() || "Partner A",
    partnerB: plan?.groom_name?.trim() || "Partner B",
  };
}

export function getTaskAssigneeSuggestions(plan?: Pick<WeddingPlan, "bride_name" | "groom_name">): string[] {
  const { partnerA, partnerB } = getPartnerLabels(plan);
  return [...new Set([partnerA, partnerB].filter(Boolean))];
}

export function formatCoupleDisplay(
  plan?: Partial<Pick<WeddingPlan, "bride_name" | "groom_name" | "title">>,
): string {
  const bride = plan?.bride_name?.trim();
  const groom = plan?.groom_name?.trim();
  if (bride && groom) return `${bride} & ${groom}`;
  if (bride) return bride;
  if (groom) return groom;
  return plan?.title ?? "My Wedding";
}

export function formatRsvpStatus(status: Guest["rsvp_status"] | undefined): string {
  const labels: Record<Guest["rsvp_status"], string> = {
    pending: "Pending",
    accepted: "Accepted",
    declined: "Declined",
  };
  return labels[status ?? "pending"];
}

export function formatGuestAttendance(attendance: Guest["attendance"] | undefined): string {
  const labels: Record<Guest["attendance"], string> = {
    full_day: "Full day",
    evening_only: "Evening only",
  };
  return labels[attendance ?? "full_day"];
}

export function isFullDayGuest(guest: Pick<Guest, "attendance">): boolean {
  return (guest.attendance ?? "full_day") === "full_day";
}

export function getSeatingAssignableGuests(guests: Guest[], includeGuestId?: string): Guest[] {
  const eligible = guests.filter(isFullDayGuest);
  if (!includeGuestId || eligible.some((guest) => guest.id === includeGuestId)) {
    return eligible;
  }

  const included = guests.find((guest) => guest.id === includeGuestId);
  return included ? [...eligible, included] : eligible;
}

export function formatGuestAddress(guest: Pick<
  Guest,
  | "address_house_number"
  | "address_street"
  | "address_line2"
  | "address_city"
  | "address_region"
  | "address_postcode"
  | "address_country"
>): string | null {
  const line1 = [guest.address_house_number, guest.address_street].filter(Boolean).join(" ").trim();
  const locality = [guest.address_city, guest.address_region].filter(Boolean).join(", ").trim();
  const line3 = [guest.address_postcode, guest.address_country].filter(Boolean).join(" ").trim();

  const lines = [line1, guest.address_line2?.trim(), locality, line3].filter(
    (line): line is string => Boolean(line),
  );

  return lines.length > 0 ? lines.join("\n") : null;
}

export function guestHasAddress(
  guest: Pick<
    Guest,
    | "address_house_number"
    | "address_street"
    | "address_line2"
    | "address_city"
    | "address_region"
    | "address_postcode"
    | "address_country"
  >,
): boolean {
  return formatGuestAddress(guest) !== null;
}

export function guestNeedsAddressWarning(
  guest: Pick<
    Guest,
    | "attendance"
    | "address_house_number"
    | "address_street"
    | "address_line2"
    | "address_city"
    | "address_region"
    | "address_postcode"
    | "address_country"
  >,
): boolean {
  return (guest.attendance ?? "full_day") === "full_day" && !guestHasAddress(guest);
}

export function formatItineraryTimeRange(startTime: string, endTime: string): string {
  return `${formatItineraryTime(startTime)} – ${formatItineraryTime(endTime)}`;
}

export function formatItineraryTime(time: string): string {
  const [hoursPart, minutesPart = "00"] = time.split(":");
  const hours = Number.parseInt(hoursPart, 10);
  const minutes = Number.parseInt(minutesPart, 10);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return time;

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: minutes === 0 ? undefined : "2-digit",
  }).format(date);
}

export function isValidItineraryTimeRange(startTime: string, endTime: string): boolean {
  return startTime.localeCompare(endTime) < 0;
}

export function dollarsToCents(dollars: number): number {
  return Math.round(dollars * 100);
}

export function centsToDollars(cents: number): number {
  return cents / 100;
}

export function generateId(): string {
  return crypto.randomUUID();
}
