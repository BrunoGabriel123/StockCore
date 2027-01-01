import { describe, expect, it } from "vitest";
import { mapDashboard, mapMovement, mapProduct, toSearchParams } from "./mappers";
import type { DashboardSummaryDto, MovementDto, ProductDto } from "./contracts";

describe("mapProduct", () => {
  it("converte Decimal e categoria aninhada", () => {
    const dto: ProductDto = {
      id: "p1",
      name: "Item",
      sku: "SKU",
      description: "d",
      categoryId: "c1",
      category: { id: "c1", name: "Limpeza" },
      quantity: 3,
      minStock: 1,
      unitCost: "12.50",
      status: "ACTIVE",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    const product = mapProduct(dto);
    expect(product.unitCost).toBe(12.5);
    expect(product.category).toBe("Limpeza");
    expect(product.categoryId).toBe("c1");
  });
});

describe("mapMovement", () => {
  it("normaliza tipo ENTRADA/SAIDA", () => {
    const dto: MovementDto = {
      id: "m1",
      productId: "p1",
      type: "SAIDA",
      quantity: 2,
      reason: "uso",
      responsibleName: "Admin",
      balanceBefore: 5,
      balanceAfter: 3,
      createdAt: "2026-01-01T00:00:00.000Z",
      product: {
        id: "p1",
        name: "Item",
        sku: "SKU",
        description: "d",
        categoryId: "c1",
        quantity: 3,
        minStock: 1,
        unitCost: 1,
        status: "ACTIVE",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    };
    const movement = mapMovement(dto);
    expect(movement.type).toBe("saida");
    expect(movement.responsible).toBe("Admin");
    expect(movement.productName).toBe("Item");
    expect(movement.balanceBefore).toBe(5);
    expect(movement.balanceAfter).toBe(3);
  });
});

describe("mapDashboard", () => {
  it("mapeia indicadores da API", () => {
    const dto: DashboardSummaryDto = {
      totalActiveProducts: 4,
      stockValue: 40,
      lowStockCount: 1,
      outOfStockCount: 1,
      movementsInPeriod: 7,
      period: { start: "", end: "" },
      entriesVsExitsByDay: [],
      productsByCategory: [{ category: "Outros", count: 4 }],
      recentMovements: [],
      criticalAlerts: [],
    };
    const metrics = mapDashboard(dto);
    expect(metrics.totalProducts).toBe(4);
    expect(metrics.stockValue).toBe(40);
    expect(metrics.movementsThisMonth).toBe(7);
  });
});

describe("toSearchParams", () => {
  it("omite valores vazios", () => {
    expect(toSearchParams({ page: 1, search: "", type: undefined })).toBe(
      "?page=1",
    );
  });
});
