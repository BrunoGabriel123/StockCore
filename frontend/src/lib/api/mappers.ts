import type {
  DashboardMetrics,
  Movement,
  MovementType,
  Product,
} from "@/domain/inventory/types";
import type {
  DashboardSummaryDto,
  MovementDto,
  ProductDto,
} from "./contracts";

export function toNumber(value: number | string | null | undefined): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function mapMovementType(type: MovementDto["type"]): MovementType {
  return String(type).toLowerCase() === "entrada" ? "entrada" : "saida";
}

export function mapProduct(dto: ProductDto): Product {
  const categoryName =
    typeof dto.category === "string"
      ? dto.category
      : dto.category?.name ?? "";
  return {
    id: dto.id,
    name: dto.name,
    sku: dto.sku,
    description: dto.description,
    category: categoryName,
    categoryId: dto.categoryId,
    quantity: dto.quantity,
    minStock: dto.minStock,
    unitCost: toNumber(dto.unitCost),
    status: dto.status,
    updatedAt: dto.updatedAt,
  };
}

export function mapMovement(dto: MovementDto): Movement {
  return {
    id: dto.id,
    productId: dto.productId,
    productName: dto.product?.name,
    type: mapMovementType(dto.type),
    quantity: dto.quantity,
    reason: dto.reason,
    responsible: dto.responsibleName,
    createdAt: dto.createdAt,
    balanceBefore: dto.balanceBefore,
    balanceAfter: dto.balanceAfter,
  };
}

export function mapDashboard(dto: DashboardSummaryDto): DashboardMetrics {
  return {
    totalProducts: dto.totalActiveProducts,
    stockValue: toNumber(dto.stockValue),
    lowStockCount: dto.lowStockCount,
    outOfStockCount: dto.outOfStockCount,
    movementsThisMonth: dto.movementsInPeriod,
    entriesVsExitsByDay: dto.entriesVsExitsByDay,
    productsByCategory: dto.productsByCategory,
    recentMovements: dto.recentMovements.map(mapMovement),
    criticalAlerts: dto.criticalAlerts.map(mapProduct),
  };
}

export function toSearchParams(
  params: Record<string, string | number | undefined | "">,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}
