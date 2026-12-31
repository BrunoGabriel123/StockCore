import { apiJson } from "@/lib/api/client";
import type { CategoryDto } from "@/lib/api/contracts";

export type Category = CategoryDto;

export async function listCategories(signal?: AbortSignal): Promise<Category[]> {
  return apiJson<Category[]>("/categories", { signal });
}

export async function createCategory(payload: {
  name: string;
  description?: string;
}): Promise<Category> {
  return apiJson<Category>("/categories", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateCategory(
  id: string,
  payload: { name?: string; description?: string },
): Promise<Category> {
  return apiJson<Category>(`/categories/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteCategory(id: string): Promise<void> {
  await apiJson<void>(`/categories/${id}`, { method: "DELETE" });
}
