"use client";

import Link from "next/link";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { resolveTargetDateRange } from "@/lib/helpers";
import {
  formatCountdownParts,
  getWeddingCountdown,
  getWeddingCountdownTarget,
} from "@/lib/weddingCountdown";
import type { WeddingDate } from "@/lib/types";

interface WeddingCountdownCardProps {
  date: WeddingDate | null | undefined;
}

function CountdownStat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center rounded-xl bg-white/80 px-6 py-4 shadow-sm">
      <span className="text-4xl font-semibold tabular-nums text-rose-700 sm:text-5xl">{value}</span>
      <span className="mt-1 text-sm font-medium uppercase tracking-wide text-stone-500">{label}</span>
    </div>
  );
}

export default function WeddingCountdownCard({ date }: WeddingCountdownCardProps) {
  const countdown = getWeddingCountdown(date);
  const hasExactTarget = getWeddingCountdownTarget(date) !== null;
  const dateLabel = resolveTargetDateRange(date).displayLabel;

  if (!hasExactTarget) {
    return (
      <Card className="border-dashed border-stone-300 bg-stone-50">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-stone-900">Wedding countdown</h2>
            <p className="mt-1 text-sm text-stone-500">
              {date
                ? `Your date is set as ${dateLabel}. Add an exact date to start the countdown.`
                : "Set your wedding date to see how long is left."}
            </p>
          </div>
          <Link href="/date">
            <Button variant="secondary">Set wedding date</Button>
          </Link>
        </div>
      </Card>
    );
  }

  if (!countdown) return null;

  const { months, days, isToday, isPast } = countdown;
  const headline = isToday
    ? "Today is the day!"
    : isPast
      ? `${formatCountdownParts(months, days)} ago`
      : formatCountdownParts(months, days);

  return (
    <Card className="overflow-hidden border-rose-100 bg-gradient-to-br from-rose-50 via-white to-stone-50 p-0">
      <div className="p-5 sm:p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-rose-600">
              {isPast ? "Since the wedding" : isToday ? "The big day" : "Countdown to the wedding"}
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-stone-900 sm:text-3xl">{headline}</h2>
            <p className="mt-2 text-sm text-stone-600">{dateLabel}</p>
          </div>

          {!isToday && (
            <div className="flex gap-4">
              <CountdownStat value={months} label={months === 1 ? "Month" : "Months"} />
              <CountdownStat value={days} label={days === 1 ? "Day" : "Days"} />
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
