"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { dateRepo } from "@/lib/db/repositories";
import { queryKeys } from "@/lib/hooks/queryKeys";
import type { DateType, Season } from "@/lib/types";

export function useWeddingDate(planId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.date(planId ?? ""),
    queryFn: () => dateRepo.get(planId!),
    enabled: !!planId,
  });
}

export function useUpdateWeddingDate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      data,
    }: {
      planId: string;
      data: {
        date_type: DateType;
        exact_date?: string;
        range_start?: string;
        range_end?: string;
        season?: Season;
        year?: number;
      };
    }) => dateRepo.update(planId, data),
    onSuccess: (_, { planId }) => qc.invalidateQueries({ queryKey: queryKeys.date(planId) }),
  });
}
