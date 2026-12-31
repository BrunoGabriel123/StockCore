import { describe, expect, it } from "vitest";
import { computeDashboardMetrics } from "@/domain/inventory/rules";
import { SEED_STATE } from "@/data/seed";

/**
 * Garante que dashboard e listagens usam a mesma fonte de métricas derivadas.
 */
describe("consistência entre telas (seed)", () => {
  const reference = new Date("2026-12-31T12:00:00.000Z");

  it("KPI de total de produtos coincide com o array de produtos", () => {
    const metrics = computeDashboardMetrics(
      SEED_STATE.products,
      SEED_STATE.movements,
      reference,
    );
    expect(metrics.totalProducts).toBe(SEED_STATE.products.length);
  });

  it("valor de estoque coincide com soma quantity * unitCost", () => {
    const expected = SEED_STATE.products.reduce(
      (s, p) => s + p.quantity * p.unitCost,
      0,
    );
    const metrics = computeDashboardMetrics(
      SEED_STATE.products,
      SEED_STATE.movements,
      reference,
    );
    expect(metrics.stockValue).toBe(expected);
  });

  it("movimentações recentes pertencem ao histórico completo", () => {
    const metrics = computeDashboardMetrics(
      SEED_STATE.products,
      SEED_STATE.movements,
      reference,
    );
    const ids = new Set(SEED_STATE.movements.map((m) => m.id));
    for (const m of metrics.recentMovements) {
      expect(ids.has(m.id)).toBe(true);
    }
  });
});