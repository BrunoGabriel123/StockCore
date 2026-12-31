"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
} from "@tanstack/react-query";
import { queryKeys } from "@/lib/api/query-keys";
import { useInvalidateInventory } from "@/hooks/use-invalidate-inventory";
import {
  createProduct,
  inactivateProduct,
  listProducts,
  updateProduct,
  type CreateProductPayload,
  type ListProductsParams,
  type UpdateProductPayload,
} from "@/services/products/products.service";

export function useProductsList(params: ListProductsParams) {
  return useQuery({
    queryKey: queryKeys.products.list(params),
    queryFn: ({ signal }) => listProducts(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useCreateProduct() {
  const invalidate = useInvalidateInventory();
  return useMutation({
    mutationFn: (payload: CreateProductPayload) => createProduct(payload),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateProduct() {
  const invalidate = useInvalidateInventory();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateProductPayload;
    }) => updateProduct(id, payload),
    onSuccess: () => invalidate(),
  });
}

export function useInactivateProduct() {
  const invalidate = useInvalidateInventory();
  return useMutation({
    mutationFn: (id: string) => inactivateProduct(id),
    onSuccess: () => invalidate(),
  });
}
