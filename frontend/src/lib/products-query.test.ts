import { describe, expect, it } from "vitest";
import { productFixture } from "./test-fixtures";
import { paginateItems, queryProducts, totalPages } from "./products-query";

const products = [
  productFixture(),
  productFixture({
    id: "2",
    name: "Beta",
    sku: "B-2",
    category: "Alimentos",
    categoryId: "c2",
    quantity: 2,
    minStock: 5,
    unitCost: 50,
    updatedAt: "2026-02-01T00:00:00.000Z",
  }),
  productFixture({
    id: "3",
    name: "Gama",
    sku: "G-3",
    quantity: 0,
    minStock: 1,
    unitCost: 20,
    updatedAt: "2026-03-01T00:00:00.000Z",
  }),
];

describe("queryProducts", () => {
  it("filtra por busca, categoria e status", () => {
    const bySearch = queryProducts(products, { search: "beta" });
    expect(bySearch).toHaveLength(1);
    const byCat = queryProducts(products, { category: "Eletrônicos" });
    expect(byCat).toHaveLength(2);
    const low = queryProducts(products, { status: "baixo" });
    expect(low.map((p) => p.id)).toContain("2");
    const out = queryProducts(products, { status: "esgotado" });
    expect(out.map((p) => p.id)).toContain("3");
  });

  it("ordena por nome asc e desc", () => {
    const asc = queryProducts(products, { sortKey: "name", sortDir: "asc" });
    expect(asc[0].name).toBe("Alpha");
    const desc = queryProducts(products, { sortKey: "name", sortDir: "desc" });
    expect(desc[0].name).toBe("Gama");
  });
});

describe("paginateItems", () => {
  it("pagina resultados", () => {
    expect(paginateItems(products, 1, 2)).toHaveLength(2);
    expect(paginateItems(products, 2, 2)).toHaveLength(1);
    expect(totalPages(3, 2)).toBe(2);
  });
});
