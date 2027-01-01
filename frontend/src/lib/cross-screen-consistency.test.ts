import { describe, expect, it } from "vitest";
import { computeDashboardMetrics } from "@/domain/inventory/rules";
import { movementFixture, productFixture } from "./test-fixtures";

describe("consistência entre telas", () => {
  const products = [
    productFixture({ id: "p1", quantity: 4, unitCost: 10 }),
    productFixture({
      id: "p2",
      sku: "B-2",
      quantity: 2,
      unitCost: 5,
      category: "Alimentos",
    }),
  ];
  const movements = [
    movementFixture({ id: "m1", productId: "p1" }),
    movementFixture({ id: "m2", productId: "p2", type: "saida" }),
  ];
  const reference = new Date("2026-12-31T12:00:00.000Z");

  it("KPI de total de produtos coincide com o array de produtos", () => {
    const metrics = computeDashboardMetrics(products, movements, reference);
    expect(metrics.totalProducts).toBe(products.length);
  });

  it("valor de estoque coincide com soma quantity * unitCost", () => {
    const expected = products.reduce((s, p) => s + p.quantity * p.unitCost, 0);
    const metrics = computeDashboardMetrics(products, movements, reference);
    expect(metrics.stockValue).toBe(expected);
  });

  it("movimentações recentes pertencem ao histórico completo", () => {
    const metrics = computeDashboardMetrics(products, movements, reference);
    const ids = new Set(movements.map((m) => m.id));
    for (const m of metrics.recentMovements) {
      expect(ids.has(m.id)).toBe(true);
    }
  });
});
