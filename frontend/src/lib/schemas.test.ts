import { describe, expect, it } from "vitest";
import { movementSchema, productSchema } from "./schemas";

describe("productSchema", () => {
  it("aceita payload válido", () => {
    const result = productSchema.safeParse({
      name: "Produto",
      sku: "A-1",
      description: "desc",
      categoryId: "11111111-1111-1111-1111-111111111111",
      initialQuantity: 0,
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
      categoryId: "11111111-1111-1111-1111-111111111111",
      initialQuantity: 0,
      minStock: 1,
      unitCost: 9.9,
    });
    expect(result.success).toBe(false);
  });

  it("rejeita valores negativos", () => {
    const result = productSchema.safeParse({
      name: "Produto",
      sku: "A-1",
      description: "desc",
      categoryId: "c1",
      initialQuantity: -1,
      minStock: -2,
      unitCost: -3,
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
    });
    expect(result.success).toBe(false);
  });

  it("não exige responsável no payload", () => {
    const result = movementSchema.safeParse({
      productId: "p1",
      type: "entrada",
      quantity: 2,
      reason: "compra",
    });
    expect(result.success).toBe(true);
  });
});
