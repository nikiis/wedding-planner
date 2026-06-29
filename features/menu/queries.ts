"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { menuRepo } from "@/lib/db/repositories";
import { queryKeys } from "@/lib/hooks/queryKeys";
import type { MenuCourse } from "@/lib/types";

export function useMenu(planId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.menu(planId ?? ""),
    queryFn: () => menuRepo.get(planId!),
    enabled: !!planId,
  });
}

export function useUpdateMenuNotes() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, notes }: { planId: string; notes: string }) =>
      menuRepo.updateNotes(planId, notes),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.menu(planId) }),
  });
}

export function useAddMenuItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      course,
      name,
      description,
    }: {
      planId: string;
      course: MenuCourse;
      name: string;
      description?: string;
    }) => menuRepo.addItem(planId, { course, name, description }),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.menu(planId) }),
  });
}

export function useUpdateMenuItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      id,
      data,
    }: {
      planId: string;
      id: string;
      data: Parameters<typeof menuRepo.updateItem>[1];
    }) => menuRepo.updateItem(id, data),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.menu(planId) }),
  });
}

export function useDeleteMenuItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, id }: { planId: string; id: string }) => menuRepo.deleteItem(id),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.menu(planId) }),
  });
}
