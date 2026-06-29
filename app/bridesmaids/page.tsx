"use client";

import AppShell from "@/components/AppShell";
import Card from "@/components/ui/Card";
import BridesmaidList from "@/features/bridesmaids/BridesmaidList";
import { usePlan } from "@/features/plan/queries";

export default function BridesmaidsPage() {
  const { data: plan } = usePlan();

  return (
    <AppShell title="Bridesmaids">
      <Card>{plan && <BridesmaidList planId={plan.id} />}</Card>
    </AppShell>
  );
}
