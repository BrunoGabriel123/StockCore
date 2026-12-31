import { beforeEach, describe, expect, it, vi } from "vitest";
import { SEED_STATE } from "@/data/seed";
import { InventoryValidationError } from "@/domain/inventory/rules";
import { LocalStorageInventoryRepository } from "./local-storage-repository";

let idCounter = 0;

beforeEach(() => {
  localStorage.clear();
  idCounter = 0;
  vi.stubGlobal("crypto", {
    randomUUID: () => {
      idCounter += 1;
      return `test-uuid-${idCounter}`;
    },
  });
});

function freshRepo() {
  return new LocalStorageInventoryRepository();
}

describe("LocalStorageInventoryRepository", () => {
  it("persiste estado no localStorage após mutação", () => {
    const repo = freshRepo();
    repo.createProduct({
      name: "Novo",
      sku: "NEW-001",
      description: "d",
      category: "Outros",
      quantity: 1,
      minStock: 0,
      unitCost: 10,
    });
    const raw = localStorage.getItem("stockcore-inventory-v1");
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw!) as { products: { sku: string }[] };
    expect(parsed.products.some((p) => p.sku === "NEW-001")).toBe(true);

    const repo2 = freshRepo();
    expect(repo2.getState().products.some((p) => p.sku === "NEW-001")).toBe(
      true,
    );
  });

  it("impede SKU duplicado (case insensitive)", () => {
    const repo = freshRepo();
    repo.resetToSeed();
    const sku = SEED_STATE.products[0].sku;
    expect(() =>
      repo.createProduct({
        name: "Dup",
        sku: sku.toLowerCase(),
        description: "d",
        category: "Outros",
        quantity: 1,
        minStock: 0,
        unitCost: 1,
      }),
    ).toThrow(/SKU/);
  });

  it("CRUD de produto sem movimentação permite exclusão", () => {
    const repo = freshRepo();
    repo.resetToSeed();
    const before = repo.getState().products.length;
    repo.createProduct({
      name: "Temp",
      sku: "TEMP-99",
      description: "d",
      category: "Outros",
      quantity: 2,
      minStock: 1,
      unitCost: 5,
    });
    const created = repo.getState().products.find((p) => p.sku === "TEMP-99")!;
    repo.updateProduct(created.id, { name: "Temp Editado", quantity: 5 });
    expect(
      repo.getState().products.find((p) => p.id === created.id)?.name,
    ).toBe("Temp Editado");
    repo.deleteProduct(created.id);
    expect(repo.getState().products.length).toBe(before);
  });

  it("impede exclusão de produto com movimentações", () => {
    const repo = freshRepo();
    repo.resetToSeed();
    const id = SEED_STATE.products[0].id;
    expect(() => repo.deleteProduct(id)).toThrow(/movimentações/);
  });

  it("registra entrada e saída atualizando estoque", () => {
    const repo = freshRepo();
    repo.resetToSeed();
    repo.createProduct({
      name: "Mov",
      sku: "MOV-1",
      description: "d",
      category: "Outros",
      quantity: 10,
      minStock: 2,
      unitCost: 1,
    });
    const product = repo.getState().products.find((p) => p.sku === "MOV-1")!;
    repo.createMovement({
      productId: product.id,
      type: "saida",
      quantity: 4,
      reason: "teste",
      responsible: "QA",
    });
    expect(
      repo.getState().products.find((p) => p.id === product.id)?.quantity,
    ).toBe(6);
    repo.createMovement({
      productId: product.id,
      type: "entrada",
      quantity: 2,
      reason: "teste",
      responsible: "QA",
    });
    expect(
      repo.getState().products.find((p) => p.id === product.id)?.quantity,
    ).toBe(8);
    expect(repo.getState().movements[0].productId).toBe(product.id);
  });

  it("impede saída que excede estoque", () => {
    const repo = freshRepo();
    repo.resetToSeed();
    const product = repo.getState().products.find((p) => p.quantity > 0)!;
    const qty = product.quantity;
    expect(() =>
      repo.createMovement({
        productId: product.id,
        type: "saida",
        quantity: qty + 1,
        reason: "x",
        responsible: "QA",
      }),
    ).toThrow(InventoryValidationError);
    expect(
      repo.getState().products.find((p) => p.id === product.id)?.quantity,
    ).toBe(qty);
  });

  it("notifica assinantes após alteração", () => {
    const repo = freshRepo();
  repo.resetToSeed();
  let calls = 0;
  const unsub = repo.subscribe(() => {
    calls += 1;
  });
    repo.createProduct({
      name: "Sub",
      sku: "SUB-1",
      description: "d",
      category: "Outros",
      quantity: 1,
      minStock: 0,
      unitCost: 1,
    });
    unsub();
    expect(calls).toBeGreaterThan(0);
  });
});