import { apiJson } from "@/lib/api/client";
import type {
  CreateMovementPayload,
  ListMovementsParams,
  MovementDto,
  PaginatedResult,
} from "@/lib/api/contracts";
import { mapMovement, toSearchParams } from "@/lib/api/mappers";
import type { Movement } from "@/domain/inventory/types";

export type { ListMovementsParams, CreateMovementPayload };

export async function listMovements(
  params: ListMovementsParams,
  signal?: AbortSignal,
): Promise<PaginatedResult<Movement>> {
  const qs = toSearchParams({
    page: params.page,
    limit: params.limit,
    productId: params.productId,
    type: params.type,
    from: params.from,
    to: params.to,
  });
  const result = await apiJson<PaginatedResult<MovementDto>>(`/movements${qs}`, {
    signal,
  });
  return {
    data: result.data.map(mapMovement),
    meta: result.meta,
  };
}

export async function getMovement(id: string, signal?: AbortSignal): Promise<Movement> {
  const dto = await apiJson<MovementDto>(`/movements/${id}`, { signal });
  return mapMovement(dto);
}

export async function createMovement(
  payload: CreateMovementPayload,
): Promise<Movement> {
  const dto = await apiJson<MovementDto>("/movements", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return mapMovement(dto);
}
