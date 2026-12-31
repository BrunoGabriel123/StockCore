import { describe, expect, it } from "vitest";
import { movementSchema, productSchema } from "./schemas";

describe("productSchema", () => {
  it("aceita payload válido", () => {
    const result = productSchema.safeParse({
      name: "Produto",
      sku: "A-1",
      description: "desc",
      category: "Outros",
      quantity: 0,
      minStock: 1,
      unitCost: 9.9,
    });
    expect(result.success).toBe(true);
  });

  it("rejeita nome curto", () => {
    const result = productSchema.safeParse({
      name: "P",
      sku: "A-1",
      description: "desc",
      category: "Outros",
      quantity: 0,
      minStock: 1,
      unitCost: 9.9,
    });
    expect(result.success).toBe(false);
  });
});

describe("movementSchema", () => {
  it("exige quantidade mínima de 1", () => {
    const result = movementSchema.safeParse({
      productId: "p1",
      type: "saida",
      quantity: 0,
      reason: "motivo",
      responsible: "resp",
    });
    expect(result.success).toBe(false);
  });
});