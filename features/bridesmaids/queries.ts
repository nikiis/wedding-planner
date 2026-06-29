"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { bridesmaidRepo } from "@/lib/db/repositories";
import { queryKeys } from "@/lib/hooks/queryKeys";

export function useBridesmaids(planId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.bridesmaids(planId ?? ""),
    queryFn: () => bridesmaidRepo.list(planId!),
    enabled: !!planId,
  });
}

export function useAddBridesmaid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      guest_id,
      role,
      notes,
    }: {
      planId: string;
      guest_id: string;
      role?: string;
      notes?: string;
    }) => bridesmaidRepo.add(planId, { guest_id, role, notes }),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.bridesmaids(planId) }),
  });
}

export function useUpdateBridesmaid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      id,
      data,
    }: {
      planId: string;
      id: string;
      data: { role?: string; notes?: string };
    }) => bridesmaidRepo.update(id, data),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.bridesmaids(planId) }),
  });
}

export function useRemoveBridesmaid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, id }: { planId: string; id: string }) => bridesmaidRepo.remove(id),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.bridesmaids(planId) }),
  });
}
