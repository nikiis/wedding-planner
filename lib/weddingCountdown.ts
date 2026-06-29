import type { WeddingDate } from "./types";

export interface WeddingCountdown {
  months: number;
  days: number;
  totalDays: number;
  targetDate: Date;
  isToday: boolean;
  isPast: boolean;
}

export function getWeddingCountdownTarget(date: WeddingDate | null | undefined): string | null {
  if (!date) return null;

  if (date.date_type === "exact" && date.exact_date) {
    return date.exact_date;
  }

  if (date.date_type === "range" && date.range_start) {
    return date.range_start.split("T")[0] ?? null;
  }

  return null;
}

function startOfDay(value: Date): Date {
  const next = new Date(value);
  next.setHours(0, 0, 0, 0);
  return next;
}

function parseLocalDate(isoDate: string): Date {
  return startOfDay(new Date(`${isoDate}T12:00:00`));
}

export function calculateWeddingCountdown(
  isoDate: string,
  referenceDate = new Date(),
): WeddingCountdown {
  const targetDate = parseLocalDate(isoDate);
  const today = startOfDay(referenceDate);
  const totalDays = Math.round((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (totalDays === 0) {
    return { months: 0, days: 0, totalDays: 0, targetDate, isToday: true, isPast: false };
  }

  if (totalDays < 0) {
    const elapsed = calculateWeddingCountdownFromDates(targetDate, today);
    return {
      months: elapsed.months,
      days: elapsed.days,
      totalDays,
      targetDate,
      isToday: false,
      isPast: true,
    };
  }

  const remaining = calculateWeddingCountdownFromDates(today, targetDate);
  return {
    months: remaining.months,
    days: remaining.days,
    totalDays,
    targetDate,
    isToday: false,
    isPast: false,
  };
}

function calculateWeddingCountdownFromDates(from: Date, to: Date): { months: number; days: number } {
  let months = 0;
  let cursor = new Date(from);

  while (true) {
    const nextMonth = new Date(cursor);
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    if (nextMonth <= to) {
      months += 1;
      cursor = nextMonth;
    } else {
      break;
    }
  }

  const days = Math.round((to.getTime() - cursor.getTime()) / (1000 * 60 * 60 * 24));
  return { months, days };
}

export function formatCountdownParts(months: number, days: number): string {
  const monthLabel = months === 1 ? "month" : "months";
  const dayLabel = days === 1 ? "day" : "days";

  if (months === 0) return `${days} ${dayLabel}`;
  if (days === 0) return `${months} ${monthLabel}`;
  return `${months} ${monthLabel} ${days} ${dayLabel}`;
}

export function getWeddingCountdown(date: WeddingDate | null | undefined): WeddingCountdown | null {
  const target = getWeddingCountdownTarget(date);
  if (!target) return null;
  return calculateWeddingCountdown(target);
}
