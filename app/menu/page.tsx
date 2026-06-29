"use client";

import AppShell from "@/components/AppShell";
import Card from "@/components/ui/Card";
import MenuPlanner from "@/features/menu/MenuPlanner";
import { usePlan } from "@/features/plan/queries";

export default function MenuPage() {
  const { data: plan } = usePlan();

  return (
    <AppShell title="Catering menu">
      <Card>{plan && <MenuPlanner planId={plan.id} />}</Card>
    </AppShell>
  );
}
