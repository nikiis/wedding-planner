"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { guestRepo } from "@/lib/db/repositories";
import { queryKeys } from "@/lib/hooks/queryKeys";
import type { Guest } from "@/lib/types";

export function useGuests(planId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.guests(planId ?? ""),
    queryFn: () => guestRepo.list(planId!),
    enabled: !!planId,
  });
}

export function useUpsertGuest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, data }: { planId: string; data: Omit<Guest, "id" | "plan_id"> & { id?: string } }) =>
      guestRepo.upsert(planId, data),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.guests(planId) }),
  });
}

export function useDeleteGuest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: { id: string; planId: string }) => guestRepo.delete(id),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.guests(planId) }),
  });
}

export function useImportGuests() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, text }: { planId: string; text: string }) => guestRepo.importCsv(planId, text),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.guests(planId) }),
  });
}
