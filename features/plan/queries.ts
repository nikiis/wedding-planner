"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { planRepo } from "@/lib/db/repositories";
import { queryKeys } from "@/lib/hooks/queryKeys";
import type { WeddingPlan } from "@/lib/types";

export function usePlan() {
  return useQuery({
    queryKey: queryKeys.plan,
    queryFn: () => planRepo.getOrCreate(),
  });
}

export function useUpdatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Pick<WeddingPlan, "title" | "onboarding_step" | "bride_name" | "groom_name">>) =>
      planRepo.updateMeta(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.plan }),
  });
}
