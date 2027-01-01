import type { MovementType, StockStatus } from "@/domain/inventory/types";

export interface PaginatedMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: PaginatedMeta;
}

export interface CategoryDto {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductDto {
  id: string;
  name: string;
  sku: string;
  description: string;
  categoryId: string;
  category?: CategoryDto | { id: string; name: string };
  quantity: number;
  minStock: number;
  unitCost: number | string;
  status: "ACTIVE" | "INACTIVE";
  updatedAt: string;
  createdAt?: string;
}

export interface MovementDto {
  id: string;
  productId: string;
  type: "ENTRADA" | "SAIDA" | MovementType;
  quantity: number;
  reason: string;
  responsibleName: string;
  performedByUserId?: string | null;
  balanceBefore: number;
  balanceAfter: number;
  createdAt: string;
  product?: ProductDto;
}

export interface DashboardSummaryDto {
  totalActiveProducts: number;
  stockValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  movementsInPeriod: number;
  period: { start: string; end: string };
  entriesVsExitsByDay: { date: string; entrada: number; saida: number }[];
  productsByCategory: { category: string; count: number }[];
  recentMovements: MovementDto[];
  criticalAlerts: ProductDto[];
}

export interface ListProductsParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  stockSituation?: StockStatus | "";
  status?: "ACTIVE" | "INACTIVE" | "ALL" | "";
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface ListMovementsParams {
  page?: number;
  limit?: number;
  productId?: string;
  type?: MovementType | "";
  from?: string;
  to?: string;
}

export interface CreateProductPayload {
  name: string;
  sku: string;
  description: string;
  categoryId: string;
  minStock: number;
  unitCost: number;
  initialQuantity?: number;
}

export interface UpdateProductPayload {
  name?: string;
  sku?: string;
  description?: string;
  categoryId?: string;
  minStock?: number;
  unitCost?: number;
}

export interface CreateMovementPayload {
  productId: string;
  type: MovementType;
  quantity: number;
  reason: string;
}
