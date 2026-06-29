"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { budgetLineItemRepo, budgetRepo } from "@/lib/db/repositories";
import { queryKeys } from "@/lib/hooks/queryKeys";

export function useBudget(planId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.budget(planId ?? ""),
    queryFn: () => budgetRepo.get(planId!),
    enabled: !!planId,
  });
}

export function useBudgetLineItems(planId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.budgetLineItems(planId ?? ""),
    queryFn: () => budgetLineItemRepo.list(planId!),
    enabled: !!planId,
  });
}

export function useSaveBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      total_cents,
      currency,
      lineItems,
    }: {
      planId: string;
      total_cents: number;
      currency: string;
      lineItems: Array<{ id?: string; label: string; amount_cents: number; sort_order: number; paid: boolean }>;
    }) => budgetRepo.save(planId, { total_cents, currency, lineItems }),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.budgetAll(planId) }),
  });
}
