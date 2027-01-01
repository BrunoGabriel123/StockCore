"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
} from "@tanstack/react-query";
import { queryKeys } from "@/lib/api/query-keys";
import { useInvalidateInventory } from "@/hooks/use-invalidate-inventory";
import {
  createMovement,
  getMovement,
  listMovements,
  type CreateMovementPayload,
  type ListMovementsParams,
} from "@/services/movements/movements.service";

export function useMovementsList(params: ListMovementsParams) {
  return useQuery({
    queryKey: queryKeys.movements.list(params),
    queryFn: ({ signal }) => listMovements(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useMovement(id: string | null) {
  return useQuery({
    queryKey: queryKeys.movements.detail(id ?? ""),
    queryFn: ({ signal }) => getMovement(id!, signal),
    enabled: Boolean(id),
  });
}

export function useCreateMovement() {
  const invalidate = useInvalidateInventory();
  return useMutation({
    mutationFn: (payload: CreateMovementPayload) => createMovement(payload),
    onSuccess: () => invalidate(),
  });
}
