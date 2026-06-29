"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { venueRepo } from "@/lib/db/repositories";
import { queryKeys } from "@/lib/hooks/queryKeys";

export function useVenue(planId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.venue(planId ?? ""),
    queryFn: () => venueRepo.get(planId!),
    enabled: !!planId,
  });
}

export function useUpdateVenue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      data,
    }: {
      planId: string;
      data: {
        name: string;
        address: string;
        postcode: string;
      };
    }) => venueRepo.update(planId, data),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.venue(planId) }),
  });
}
