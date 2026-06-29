"use client";

import AppShell from "@/components/AppShell";
import Card from "@/components/ui/Card";
import BudgetForm from "@/features/budget/BudgetForm";
import { usePlan } from "@/features/plan/queries";

export default function BudgetPage() {
  const { data: plan } = usePlan();

  return (
    <AppShell title="Budget">
      <Card>{plan && <BudgetForm planId={plan.id} />}</Card>
    </AppShell>
  );
}
