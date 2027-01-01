"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/api/query-keys";
import { getDashboardSummary } from "@/services/dashboard/dashboard.service";

export function useDashboard() {
  return useQuery({
    queryKey: queryKeys.dashboard.summary(),
    queryFn: ({ signal }) => getDashboardSummary(signal),
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}
