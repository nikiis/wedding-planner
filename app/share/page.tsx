"use client";

import { Suspense } from "react";
import AppShell from "@/components/AppShell";
import Card from "@/components/ui/Card";
import SharePanel from "@/features/share/SharePanel";
import { usePlan } from "@/features/plan/queries";

function ShareContent() {
  const { data: plan } = usePlan();
  return <Card>{plan && <SharePanel planId={plan.id} />}</Card>;
}

export default function SharePage() {
  return (
    <AppShell title="Share & sync">
      <Suspense fallback={<p className="text-stone-500">Loading…</p>}>
        <ShareContent />
      </Suspense>
    </AppShell>
  );
}
