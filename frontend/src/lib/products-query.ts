import { getStockStatus } from "@/domain/inventory/rules";
import type { Product, ProductCategory, StockStatus } from "@/domain/inventory/types";

export type ProductSortKey = "name" | "sku" | "quantity" | "unitCost" | "updatedAt";
export type SortDirection = "asc" | "desc";

export interface ProductQueryParams {
  search?: string;
  category?: ProductCategory | "";
  status?: StockStatus | "";
  sortKey?: ProductSortKey;
  sortDir?: SortDirection;
}

export function queryProducts(
  products: Product[],
  {
    search = "",
    category = "",
    status = "",
    sortKey = "name",
    sortDir = "asc",
  }: ProductQueryParams,
): Product[] {
  const q = search.trim().toLowerCase();
  let list = [...products];

  if (q) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q),
    );
  }
  if (category) {
    list = list.filter((p) => p.category === category);
  }
  if (status) {
    list = list.filter(
      (p) => getStockStatus(p.quantity, p.minStock) === status,
    );
  }

  list.sort((a, b) => {
    const av = a[sortKey];
    const bv = b[sortKey];
    const cmp =
      typeof av === "string" && typeof bv === "string"
        ? av.localeCompare(bv, "pt-BR")
        : Number(av) - Number(bv);
    return sortDir === "asc" ? cmp : -cmp;
  });

  return list;
}

export function paginateItems<T>(items: T[], page: number, pageSize: number): T[] {
  const safePage = Math.max(1, page);
  const start = (safePage - 1) * pageSize;
  return items.slice(start, start + pageSize);
}

export function totalPages(itemCount: number, pageSize: number): number {
  return Math.max(1, Math.ceil(itemCount / pageSize));
}