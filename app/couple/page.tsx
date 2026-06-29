"use client";

import AppShell from "@/components/AppShell";
import Card from "@/components/ui/Card";
import CoupleForm from "@/features/couple/CoupleForm";

export default function CouplePage() {
  return (
    <AppShell title="Couple details">
      <Card>
        <CoupleForm />
      </Card>
    </AppShell>
  );
}
