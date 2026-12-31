import { apiJson } from "@/lib/api/client";
import type {
  CreateProductPayload,
  ListProductsParams,
  PaginatedResult,
  ProductDto,
  UpdateProductPayload,
} from "@/lib/api/contracts";
import { mapProduct, toSearchParams } from "@/lib/api/mappers";
import type { Product } from "@/domain/inventory/types";

export type { ListProductsParams, CreateProductPayload, UpdateProductPayload };

export async function listProducts(
  params: ListProductsParams,
  signal?: AbortSignal,
): Promise<PaginatedResult<Product>> {
  const qs = toSearchParams({
    page: params.page,
    limit: params.limit,
    search: params.search,
    categoryId: params.categoryId,
    stockSituation: params.stockSituation,
    status: params.status,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
  });
  const result = await apiJson<PaginatedResult<ProductDto>>(`/products${qs}`, {
    signal,
  });
  return {
    data: result.data.map(mapProduct),
    meta: result.meta,
  };
}

export async function getProduct(id: string, signal?: AbortSignal): Promise<Product> {
  const dto = await apiJson<ProductDto>(`/products/${id}`, { signal });
  return mapProduct(dto);
}

export async function createProduct(payload: CreateProductPayload): Promise<Product> {
  const dto = await apiJson<ProductDto>("/products", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return mapProduct(dto);
}

export async function updateProduct(
  id: string,
  payload: UpdateProductPayload,
): Promise<Product> {
  const dto = await apiJson<ProductDto>(`/products/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return mapProduct(dto);
}

export async function inactivateProduct(id: string): Promise<Product> {
  const dto = await apiJson<ProductDto>(`/products/${id}`, {
    method: "DELETE",
  });
  return mapProduct(dto);
}
