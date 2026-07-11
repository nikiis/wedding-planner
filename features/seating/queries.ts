"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { seatingRepo } from "@/lib/db/repositories";
import { queryKeys } from "@/lib/hooks/queryKeys";
import type { SeatingLayoutType } from "@/lib/types";

export function useSeatingRooms(planId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.seatingRooms(planId ?? ""),
    queryFn: () => seatingRepo.ensureDefaultRoom(planId!),
    enabled: !!planId,
  });
}

export function useSeatingLayout(
  planId: string | undefined,
  layoutType: SeatingLayoutType,
  roomId?: string | null,
) {
  return useQuery({
    queryKey: queryKeys.seating(planId ?? "", layoutType, roomId),
    queryFn: () => seatingRepo.getLayout(planId!, layoutType, roomId),
    enabled: !!planId && (layoutType !== "reception" || !!roomId),
  });
}

export function useAddSeatingRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, name }: { planId: string; name?: string }) =>
      seatingRepo.addRoom(planId, name),
    onSuccess: (_, { planId }) => {
      qc.invalidateQueries({ queryKey: queryKeys.seatingRooms(planId) });
      qc.invalidateQueries({ queryKey: queryKeys.seatingAll(planId) });
    },
  });
}

export function useRenameSeatingRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, id, name }: { planId: string; id: string; name: string }) =>
      seatingRepo.renameRoom(id, name),
    onSuccess: (_, { planId }) => {
      qc.invalidateQueries({ queryKey: queryKeys.seatingRooms(planId) });
      qc.invalidateQueries({ queryKey: queryKeys.seatingAll(planId) });
    },
  });
}

export function useDeleteSeatingRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, id }: { planId: string; id: string }) => seatingRepo.deleteRoom(id),
    onSuccess: (_, { planId }) => {
      qc.invalidateQueries({ queryKey: queryKeys.seatingRooms(planId) });
      qc.invalidateQueries({ queryKey: queryKeys.seatingAll(planId) });
    },
  });
}

export function useAddSeatingTable() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      layoutType,
      roomId,
    }: {
      planId: string;
      layoutType: SeatingLayoutType;
      roomId?: string | null;
    }) => seatingRepo.addTable(planId, layoutType, roomId),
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
