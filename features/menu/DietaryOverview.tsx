"use client";

import Link from "next/link";
import DonutChart from "@/components/charts/DonutChart";
import { getGuestDietaryStats } from "@/lib/guestDietaryStats";
import type { Guest } from "@/lib/types";

interface DietaryOverviewProps {
  guests: Guest[];
}

const DIETARY_COLORS = {
  withRequirements: "#f59e0b",
  withoutRequirements: "#d6d3d1",
};

const REQUIREMENT_BAR_COLORS = [
  "#f59e0b",
  "#fb923c",
  "#fbbf24",
  "#f97316",
  "#ea580c",
  "#d97706",
  "#78716c",
];

export default function DietaryOverview({ guests }: DietaryOverviewProps) {
  const stats = getGuestDietaryStats(guests);
  const maxRequirementCount = stats.requirements[0]?.count ?? 0;

  return (
    <section className="rounded-lg border border-stone-200 bg-stone-50 p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-medium text-stone-900">Dietary overview</h2>
          <p className="mt-1 text-sm text-stone-500">
            Based on guests who haven&apos;t declined (excludes declined RSVPs).
          </p>
        </div>
        <Link href="/guests" className="cursor-pointer text-sm text-rose-600 hover:underline">
          Manage guests
        </Link>
      </div>

      {stats.total === 0 ? (
        <p className="mt-4 text-sm text-stone-500">
          Add guests to see dietary requirements for catering.
        </p>
      ) : (
        <div className="mt-4 grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-start">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center lg:flex-col">
            <DonutChart
              segments={[
                {
                  label: "With dietary requirements",
                  value: stats.withRequirements,
                  color: DIETARY_COLORS.withRequirements,
                },
                {
                  label: "No dietary requirements",
                  value: stats.withoutRequirements,
                  color: DIETARY_COLORS.withoutRequirements,
                },
              ]}
              centerLabel={String(stats.withRequirements)}
              centerSubLabel="with needs"
            />

            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-amber-500" />
                <span className="text-stone-700">
                  With requirements{" "}
                  <span className="font-medium text-stone-900">{stats.withRequirements}</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-stone-300" />
                <span className="text-stone-700">
                  No requirements{" "}
                  <span className="font-medium text-stone-900">{stats.withoutRequirements}</span>
                </span>
              </div>
              <p className="pt-1 text-xs text-stone-500">{stats.total} guests in total</p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-medium text-stone-900">Requirements breakdown</h3>
            {stats.requirements.length === 0 ? (
              <p className="mt-2 text-sm text-stone-500">No dietary requirements recorded yet.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {stats.requirements.map((requirement, index) => {
                  const width =
                    maxRequirementCount > 0
                      ? Math.max(8, (requirement.count / maxRequirementCount) * 100)
                      : 0;
                  const color = REQUIREMENT_BAR_COLORS[index % REQUIREMENT_BAR_COLORS.length];

                  return (
                    <li key={requirement.label}>
                      <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                        <span className="text-stone-700">{requirement.label}</span>
                        <span className="shrink-0 font-medium tabular-nums text-stone-900">
                          {requirement.count}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-stone-200">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${width}%`, backgroundColor: color }}
                          role="presentation"
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
