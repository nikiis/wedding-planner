"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { seatingRepo } from "@/lib/db/repositories";
import { queryKeys } from "@/lib/hooks/queryKeys";
import type { SeatingLayoutType } from "@/lib/types";

export function useSeatingLayout(planId: string | undefined, layoutType: SeatingLayoutType) {
  return useQuery({
    queryKey: queryKeys.seating(planId ?? "", layoutType),
    queryFn: () => seatingRepo.getLayout(planId!, layoutType),
    enabled: !!planId,
  });
}

export function useAddSeatingTable() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, layoutType }: { planId: string; layoutType: SeatingLayoutType }) =>
      seatingRepo.addTable(planId, layoutType),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.seatingAll(planId) }),
  });
}

export function useUpdateSeatingTable() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      id,
      data,
    }: {
      planId: string;
      id: string;
      data: Parameters<typeof seatingRepo.updateTable>[1];
    }) => seatingRepo.updateTable(id, data),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.seatingAll(planId) }),
  });
}

export function useDeleteSeatingTable() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, id }: { planId: string; id: string }) => seatingRepo.deleteTable(id),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.seatingAll(planId) }),
  });
}

export function useAssignSeat() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      layoutType,
      tableId,
      seatIndex,
      guestId,
    }: {
      planId: string;
      layoutType: SeatingLayoutType;
      tableId: string;
      seatIndex: number;
      guestId: string | null;
    }) => seatingRepo.assignSeat(planId, layoutType, tableId, seatIndex, guestId),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.seatingAll(planId) }),
  });
}
