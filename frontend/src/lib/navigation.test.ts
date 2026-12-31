import { describe, expect, it } from "vitest";
import { getPageTitle, MAIN_NAV } from "./navigation";

describe("navigation", () => {
  it("define as três rotas principais", () => {
    expect(MAIN_NAV.map((n) => n.href)).toEqual([
      "/",
      "/produtos",
      "/movimentacoes",
    ]);
  });

  it("resolve títulos por pathname", () => {
    expect(getPageTitle("/")).toBe("Dashboard");
    expect(getPageTitle("/produtos")).toBe("Produtos");
    expect(getPageTitle("/movimentacoes")).toBe("Movimentações");
  });
});