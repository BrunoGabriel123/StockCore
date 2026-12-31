import type { ListMovementsParams, ListProductsParams } from "./contracts";

export const queryKeys = {
  dashboard: {
    all: ["dashboard"] as const,
    summary: () => [...queryKeys.dashboard.all, "summary"] as const,
  },
  products: {
    all: ["products"] as const,
    lists: () => [...queryKeys.products.all, "list"] as const,
    list: (params: ListProductsParams) =>
      [...queryKeys.products.lists(), params] as const,
    details: () => [...queryKeys.products.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.products.details(), id] as const,
  },
  categories: {
    all: ["categories"] as const,
    list: () => [...queryKeys.categories.all, "list"] as const,
  },
  movements: {
    all: ["movements"] as const,
    lists: () => [...queryKeys.movements.all, "list"] as const,
    list: (params: ListMovementsParams) =>
      [...queryKeys.movements.lists(), params] as const,
    details: () => [...queryKeys.movements.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.movements.details(), id] as const,
  },
  auth: {
    all: ["auth"] as const,
    me: () => [...queryKeys.auth.all, "me"] as const,
  },
};
