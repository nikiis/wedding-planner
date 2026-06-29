"use client";

import Link from "next/link";
import DonutChart from "@/components/charts/DonutChart";
import Card from "@/components/ui/Card";
import { getGuestAttendanceStats } from "@/lib/guestAttendanceStats";
import type { Guest } from "@/lib/types";

interface GuestAttendanceChartProps {
  guests: Guest[];
}

const ATTENDANCE_COLORS = {
  fullDay: "#3b82f6",
  eveningOnly: "#8b5cf6",
};

export default function GuestAttendanceChart({ guests }: GuestAttendanceChartProps) {
  const stats = getGuestAttendanceStats(guests);

  return (
    <Link href="/guests" className="cursor-pointer">
      <Card className="h-full transition-shadow hover:shadow-md">
        <p className="text-sm font-medium text-stone-500">Attendance</p>

        {stats.total === 0 ? (
          <p className="mt-3 text-stone-400 italic">Add your guests</p>
        ) : (
          <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-center">
            <DonutChart
              segments={[
                { label: "Full day", value: stats.fullDay, color: ATTENDANCE_COLORS.fullDay },
                { label: "Evening only", value: stats.eveningOnly, color: ATTENDANCE_COLORS.eveningOnly },
              ]}
              centerLabel={String(stats.total)}
              centerSubLabel="guests"
            />

            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-blue-500" />
                <span className="text-stone-700">
                  Full day <span className="font-medium text-stone-900">{stats.fullDay}</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-violet-500" />
                <span className="text-stone-700">
                  Evening only <span className="font-medium text-stone-900">{stats.eveningOnly}</span>
                </span>
              </div>
            </div>
          </div>
        )}
      </Card>
    </Link>
  );
}
