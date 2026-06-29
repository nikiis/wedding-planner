"use client";

import { useEffect, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { onPlanChange } from "@/lib/sync/planChangeBus";
import { initPlanSync } from "@/lib/sync/planSync";
import { usePlan } from "@/features/plan/queries";

export default function SyncProvider({ children }: { children: ReactNode }) {
  const { data: plan } = usePlan();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!plan?.id) return;

    const cleanup = initPlanSync(plan.id);

    const unsubscribe = onPlanChange(() => {
      queryClient.invalidateQueries();
    });

    return () => {
      cleanup();
      unsubscribe();
    };
  }, [plan?.id, queryClient]);

  return children;
}
