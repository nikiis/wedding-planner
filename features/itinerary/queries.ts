"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { itineraryRepo } from "@/lib/db/repositories";
import { queryKeys } from "@/lib/hooks/queryKeys";

export function useItineraryEvents(planId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.itinerary(planId ?? ""),
    queryFn: () => itineraryRepo.list(planId!),
    enabled: !!planId,
  });
}

export function useAddItineraryEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      title,
      start_time,
      end_time,
      notes,
    }: {
      planId: string;
      title: string;
      start_time: string;
      end_time?: string;
      notes?: string;
    }) => itineraryRepo.add(planId, { title, start_time, end_time, notes }),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.itinerary(planId) }),
  });
}

export function useUpdateItineraryEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      id,
      data,
    }: {
      planId: string;
      id: string;
      data: Parameters<typeof itineraryRepo.update>[1];
    }) => itineraryRepo.update(id, data),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.itinerary(planId) }),
  });
}

export function useDeleteItineraryEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, id }: { planId: string; id: string }) => itineraryRepo.delete(id),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.itinerary(planId) }),
  });
}
