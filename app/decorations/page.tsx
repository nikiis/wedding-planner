"use client";

import AppShell from "@/components/AppShell";
import Card from "@/components/ui/Card";
import DecorationsPlanner from "@/features/decorations/DecorationsPlanner";
import { usePlan } from "@/features/plan/queries";

export default function DecorationsPage() {
  const { data: plan } = usePlan();

  return (
    <AppShell title="Decorations" wide>
      <Card>{plan && <DecorationsPlanner planId={plan.id} />}</Card>
    </AppShell>
  );
}
