"use client";

import AppShell from "@/components/AppShell";
import Card from "@/components/ui/Card";
import DateForm from "@/features/date/DateForm";
import { usePlan } from "@/features/plan/queries";

export default function DatePage() {
  const { data: plan } = usePlan();

  return (
    <AppShell title="Wedding date">
      <Card>{plan && <DateForm planId={plan.id} />}</Card>
    </AppShell>
  );
}
