import { describe, expect, it } from "vitest";
import {
  applyMovementToProduct,
  computeDashboardMetrics,
  getStockStatus,
  InventoryValidationError,
  validateMovement,
} from "./rules";
import type { Movement, Product } from "./types";

const baseProduct: Product = {
  id: "p1",
  name: "Item",
  sku: "SKU-1",
  description: "Desc",
  category: "Outros",
  quantity: 10,
  minStock: 5,
  unitCost: 100,
  updatedAt: "2026-01-01T10:00:00.000Z",
};

describe("getStockStatus", () => {
  it("classifica esgotado, baixo e normal", () => {
    expect(getStockStatus(0, 5)).toBe("esgotado");
    expect(getStockStatus(3, 5)).toBe("baixo");
    expect(getStockStatus(10, 5)).toBe("normal");
  });
});

describe("validateMovement", () => {
  it("rejeita quantidade zero ou negativa", () => {
    expect(() => validateMovement(baseProduct, "entrada", 0)).toThrow(
      InventoryValidationError,
    );
  });

  it("impede saída maior que o estoque", () => {
    expect(() => validateMovement(baseProduct, "saida", 11)).toThrow(
      /estoque disponível/,
    );
  });

  it("permite saída dentro do estoque", () => {
    expect(() => validateMovement(baseProduct, "saida", 10)).not.toThrow();
  });
});

describe("applyMovementToProduct", () => {
  it("atualiza quantidade em entrada e saída", () => {
    const in_ = applyMovementToProduct(baseProduct, "entrada", 5);
    expect(in_.quantity).toBe(15);
    const out = applyMovementToProduct(baseProduct, "saida", 4);
    expect(out.quantity).toBe(6);
  });
});

describe("computeDashboardMetrics", () => {
  const reference = new Date("2026-12-15T12:00:00.000Z");
  const products: Product[] = [
    baseProduct,
    { ...baseProduct, id: "p2", quantity: 0, minStock: 2, unitCost: 50 },
  ];
  const movements: Movement[] = [
    {
      id: "m1",
      productId: "p1",
      type: "entrada",
      quantity: 3,
      reason: "r",
      responsible: "a",
      createdAt: "2026-12-10T10:00:00.000Z",
    },
    {
      id: "m2",
      productId: "p1",
      type: "saida",
      quantity: 1,
      reason: "r",
      responsible: "a",
      createdAt: "2026-12-20T10:00:00.000Z",
    },
    {
      id: "m3",
      productId: "p1",
      type: "entrada",
      quantity: 1,
      reason: "r",
      responsible: "a",
      createdAt: "2025-11-01T10:00:00.000Z",
    },
  ];

  it("calcula KPIs e séries a partir do estado", () => {
    const m = computeDashboardMetrics(products, movements, reference);
    expect(m.totalProducts).toBe(2);
    expect(m.stockValue).toBe(10 * 100);
    expect(m.outOfStockCount).toBe(1);
    expect(m.movementsThisMonth).toBe(2);
    expect(m.entriesVsExitsByDay).toHaveLength(31);
    expect(m.productsByCategory.some((c) => c.category === "Outros")).toBe(true);
    expect(m.recentMovements[0].id).toBe("m2");
    expect(m.criticalAlerts.length).toBeGreaterThan(0);
  });
});