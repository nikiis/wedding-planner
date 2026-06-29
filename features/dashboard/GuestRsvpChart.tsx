"use client";

import Link from "next/link";
import DonutChart from "@/components/charts/DonutChart";
import Card from "@/components/ui/Card";
import { getGuestRsvpStats } from "@/lib/guestRsvpStats";
import type { Guest } from "@/lib/types";

interface GuestRsvpChartProps {
  guests: Guest[];
}

const RSVP_COLORS = {
  rsvped: "#10b981",
  notRsvped: "#d6d3d1",
};

export default function GuestRsvpChart({ guests }: GuestRsvpChartProps) {
  const stats = getGuestRsvpStats(guests);

  return (
    <Link href="/guests" className="cursor-pointer">
      <Card className="h-full transition-shadow hover:shadow-md">
        <p className="text-sm font-medium text-stone-500">Guests</p>

        {stats.total === 0 ? (
          <p className="mt-3 text-stone-400 italic">Add your guests</p>
        ) : (
          <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-center">
            <DonutChart
              segments={[
                { label: "RSVPed", value: stats.rsvped, color: RSVP_COLORS.rsvped },
                { label: "Not RSVPed", value: stats.notRsvped, color: RSVP_COLORS.notRsvped },
              ]}
              centerLabel={String(stats.total)}
              centerSubLabel="guests"
            />

            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-emerald-500" />
                <span className="text-stone-700">
                  RSVPed <span className="font-medium text-stone-900">{stats.rsvped}</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-stone-300" />
                <span className="text-stone-700">
                  Not RSVPed <span className="font-medium text-stone-900">{stats.notRsvped}</span>
                </span>
              </div>
            </div>
          </div>
        )}
      </Card>
    </Link>
  );
}
