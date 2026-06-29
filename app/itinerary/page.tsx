"use client";

import AppShell from "@/components/AppShell";
import Card from "@/components/ui/Card";
import ItineraryPlanner from "@/features/itinerary/ItineraryPlanner";
import { usePlan } from "@/features/plan/queries";

export default function ItineraryPage() {
  const { data: plan } = usePlan();

  return (
    <AppShell title="Day itinerary">
      <Card>{plan && <ItineraryPlanner planId={plan.id} />}</Card>
    </AppShell>
  );
}
