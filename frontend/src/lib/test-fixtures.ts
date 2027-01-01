import type { Movement, Product } from "@/domain/inventory/types";

export function productFixture(overrides: Partial<Product> = {}): Product {
  return {
    id: "1",
    name: "Alpha",
    sku: "A-1",
    description: "",
    category: "Eletrônicos",
    categoryId: "c1",
    quantity: 10,
    minStock: 5,
    unitCost: 100,
    status: "ACTIVE",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

export function movementFixture(overrides: Partial<Movement> = {}): Movement {
  return {
    id: "m1",
    productId: "p1",
    productName: "Alpha",
    type: "entrada",
    quantity: 1,
    reason: "a",
    responsible: "x",
    createdAt: "2026-12-01T10:00:00.000Z",
    balanceBefore: 0,
    balanceAfter: 1,
    ...overrides,
  };
}
