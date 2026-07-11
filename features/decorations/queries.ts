"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { decorationsRepo } from "@/lib/db/repositories";
import { queryKeys } from "@/lib/hooks/queryKeys";

export function useDecorationItems(planId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.decorations(planId ?? ""),
    queryFn: async () => {
      const [items, images] = await Promise.all([
        decorationsRepo.listItems(planId!),
        decorationsRepo.listImages(planId!),
      ]);
      return { items, images };
    },
    enabled: !!planId,
  });
}

export function useAddDecorationItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      title,
      parent_id,
    }: {
      planId: string;
      title: string;
      parent_id?: string | null;
    }) => decorationsRepo.addItem(planId, { title, parent_id }),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.decorations(planId) }),
  });
}

export function useUpdateDecorationItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      id,
      data,
    }: {
      planId: string;
      id: string;
      data: Parameters<typeof decorationsRepo.updateItem>[1];
    }) => decorationsRepo.updateItem(id, data),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.decorations(planId) }),
  });
}

export function useDeleteDecorationItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, id }: { planId: string; id: string }) => decorationsRepo.deleteItem(id),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.decorations(planId) }),
  });
}

export function useAddDecorationImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      itemId,
      data_url,
      caption,
    }: {
      planId: string;
      itemId: string;
      data_url: string;
      caption?: string;
    }) => decorationsRepo.addImage(planId, itemId, { data_url, caption }),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.decorations(planId) }),
  });
}

export function useDeleteDecorationImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, id }: { planId: string; id: string }) => decorationsRepo.deleteImage(id),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.decorations(planId) }),
  });
}
