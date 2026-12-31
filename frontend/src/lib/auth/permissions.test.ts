import { describe, expect, it } from "vitest";
import { Permission, roleHasPermission } from "./permissions";

describe("roleHasPermission", () => {
  it("ADMIN tem escrita em produtos", () => {
    expect(roleHasPermission("ADMIN", Permission.PRODUCTS_WRITE)).toBe(true);
  });

  it("OPERATOR não edita produtos", () => {
    expect(roleHasPermission("OPERATOR", Permission.PRODUCTS_WRITE)).toBe(false);
    expect(roleHasPermission("OPERATOR", Permission.MOVEMENTS_WRITE)).toBe(
      true,
    );
  });

  it("VIEWER é somente leitura", () => {
    expect(roleHasPermission("VIEWER", Permission.MOVEMENTS_READ)).toBe(true);
    expect(roleHasPermission("VIEWER", Permission.MOVEMENTS_WRITE)).toBe(false);
  });
});