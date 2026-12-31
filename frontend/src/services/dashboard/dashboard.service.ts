import { apiJson } from "@/lib/api/client";
import type { DashboardSummaryDto } from "@/lib/api/contracts";
import { mapDashboard } from "@/lib/api/mappers";
import type { DashboardMetrics } from "@/domain/inventory/types";

export async function getDashboardSummary(
  signal?: AbortSignal,
): Promise<DashboardMetrics> {
  const dto = await apiJson<DashboardSummaryDto>("/dashboard/summary", {
    signal,
  });
  return mapDashboard(dto);
}
