"use client";

import AppShell from "@/components/AppShell";
import Card from "@/components/ui/Card";
import VenueForm from "@/features/venue/VenueForm";
import { usePlan } from "@/features/plan/queries";

export default function VenuePage() {
  const { data: plan } = usePlan();

  return (
    <AppShell title="Venue">
      <Card>{plan && <VenueForm planId={plan.id} />}</Card>
    </AppShell>
  );
}
