"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { taskRepo } from "@/lib/db/repositories";
import { queryKeys } from "@/lib/hooks/queryKeys";
import type { TaskStatus } from "@/lib/types";

export function useTasks(planId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.tasks(planId ?? ""),
    queryFn: () => taskRepo.list(planId!),
    enabled: !!planId,
  });
}

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      title,
      assignee,
      status,
    }: {
      planId: string;
      title: string;
      assignee?: string;
      status?: TaskStatus;
    }) => taskRepo.create(planId, { title, assignee, status }),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.tasks(planId) }),
  });
}

export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      id,
      data,
    }: {
      planId: string;
      id: string;
      data: { title?: string; assignee?: string; status?: TaskStatus; sort_order?: number };
    }) => taskRepo.update(id, data),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.tasks(planId) }),
  });
}

export function useMoveTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, id, status }: { planId: string; id: string; status: TaskStatus }) =>
      taskRepo.move(planId, id, status),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.tasks(planId) }),
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, id }: { planId: string; id: string }) => taskRepo.delete(id),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.tasks(planId) }),
  });
}
