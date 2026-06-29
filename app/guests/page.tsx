"use client";

import AppShell from "@/components/AppShell";
import Card from "@/components/ui/Card";
import GuestList from "@/features/guests/GuestList";
import { usePlan } from "@/features/plan/queries";

export default function GuestsPage() {
  const { data: plan } = usePlan();

  return (
    <AppShell title="Guest list">
      <Card>{plan && <GuestList planId={plan.id} />}</Card>
    </AppShell>
  );
}
