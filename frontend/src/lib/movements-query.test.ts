import { describe, expect, it } from "vitest";
import type { Movement } from "@/domain/inventory/types";
import { queryMovements } from "./movements-query";

const movements: Movement[] = [
  {
    id: "m1",
    productId: "p1",
    type: "entrada",
    quantity: 1,
    reason: "a",
    responsible: "x",
    createdAt: "2026-12-01T10:00:00.000Z",
  },
  {
    id: "m2",
    productId: "p2",
    type: "saida",
    quantity: 2,
    reason: "b",
    responsible: "y",
    createdAt: "2026-12-20T10:00:00.000Z",
  },
  {
    id: "m3",
    productId: "p1",
    type: "saida",
    quantity: 1,
    reason: "c",
    responsible: "z",
    createdAt: "2026-11-15T10:00:00.000Z",
  },
];

describe("queryMovements", () => {
  it("filtra por produto e tipo", () => {
    const p1 = queryMovements(movements, { productId: "p1" });
    expect(p1).toHaveLength(2);
    const saida = queryMovements(movements, { type: "saida" });
    expect(saida).toHaveLength(2);
  });

  it("filtra por período e ordena do mais recente", () => {
    const filtered = queryMovements(movements, {
      fromDate: "2026-12-01",
      toDate: "2026-12-31",
    });
    expect(filtered).toHaveLength(2);
    expect(filtered[0].id).toBe("m2");
  });
});