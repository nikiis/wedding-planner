"use client";

import { useState } from "react";
import AppShell from "@/components/AppShell";
import { usePlan } from "@/features/plan/queries";
import { SEATING_LAYOUTS } from "@/lib/seatingConstants";
import ReceptionRoomTabs from "@/features/seating/ReceptionRoomTabs";
import SeatingPlanner from "@/features/seating/SeatingPlanner";
import type { SeatingLayoutType } from "@/lib/types";

export default function SeatingPage() {
  const { data: plan } = usePlan();
  const [layoutType, setLayoutType] = useState<SeatingLayoutType>("reception");
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

  return (
    <AppShell title="Seating chart" wide>
      {plan && (
        <div className="space-y-6">
          <div className="border-b border-stone-200">
            <nav className="-mb-px flex gap-6" aria-label="Seating layouts">
              {SEATING_LAYOUTS.map((layout) => (
                <button
                  key={layout.type}
                  type="button"
                  onClick={() => setLayoutType(layout.type)}
                  className={`cursor-pointer border-b-2 pb-3 text-sm font-medium transition-colors ${
                    layoutType === layout.type
                      ? "border-rose-500 text-rose-700"
                      : "border-transparent text-stone-500 hover:border-stone-300 hover:text-stone-700"
                  }`}
                >
                  {layout.label}
                </button>
              ))}
            </nav>
            <p className="pb-4 pt-2 text-sm text-stone-500">
              {SEATING_LAYOUTS.find((layout) => layout.type === layoutType)?.description}
            </p>

            {layoutType === "reception" && (
              <div className="pb-4">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-stone-400">
                  Rooms
                </p>
                <ReceptionRoomTabs
                  planId={plan.id}
                  selectedRoomId={selectedRoomId}
                  onSelectRoom={setSelectedRoomId}
                />
              </div>
            )}
          </div>

          {layoutType === "ceremony" ? (
            <SeatingPlanner key="ceremony" planId={plan.id} layoutType="ceremony" />
          ) : selectedRoomId ? (
            <SeatingPlanner
              key={selectedRoomId}
              planId={plan.id}
              layoutType="reception"
              roomId={selectedRoomId}
            />
          ) : (
            <p className="text-stone-500">Loading room layout…</p>
          )}
        </div>
      )}
    </AppShell>
  );
}
