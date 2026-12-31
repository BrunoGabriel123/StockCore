import { SEED_STATE } from "@/data/seed";
import { InventoryValidationError } from "@/domain/inventory/rules";
import {
  applyMovementToProduct,
  validateMovement,
} from "@/domain/inventory/rules";
import type { InventoryState, Movement, Product } from "@/domain/inventory/types";
import type {
  CreateMovementInput,
  CreateProductInput,
  UpdateProductInput,
} from "./types";
import type { InventoryListener, InventoryRepository } from "./inventory-repository";

const STORAGE_KEY = "stockcore-inventory-v1";

function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

function cloneState(state: InventoryState): InventoryState {
  return structuredClone(state);
}

export class LocalStorageInventoryRepository implements InventoryRepository {
  private state: InventoryState;
  private listeners = new Set<InventoryListener>();
  private hydrated = false;

  constructor() {
    this.state = cloneState(SEED_STATE);
  }

  private ensureHydrated(): void {
    if (this.hydrated || typeof window === "undefined") return;
    this.hydrated = true;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as InventoryState;
        if (parsed.products && parsed.movements) {
          this.state = parsed;
        }
      } else {
        this.persist();
      }
    } catch {
      this.state = cloneState(SEED_STATE);
      this.persist();
    }
  }

  private persist(): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }

  getState(): InventoryState {
    this.ensureHydrated();
    return this.state;
  }

  subscribe(listener: InventoryListener): () => void {
    this.ensureHydrated();
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  createProduct(input: CreateProductInput): void {
    this.ensureHydrated();
    const skuExists = this.state.products.some(
      (p) => p.sku.toLowerCase() === input.sku.toLowerCase(),
    );
    if (skuExists) {
      throw new InventoryValidationError("Já existe um produto com este SKU.");
    }
    const product: Product = {
      id: generateId("p"),
      ...input,
      updatedAt: new Date().toISOString(),
    };
    this.state = {
      ...this.state,
      products: [...this.state.products, product],
    };
    this.persist();
    this.emit();
  }

  updateProduct(id: string, input: UpdateProductInput): void {
    this.ensureHydrated();
    const index = this.state.products.findIndex((p) => p.id === id);
    if (index === -1) {
      throw new InventoryValidationError("Produto não encontrado.");
    }
    if (input.sku) {
      const skuExists = this.state.products.some(
        (p) =>
          p.id !== id && p.sku.toLowerCase() === input.sku!.toLowerCase(),
      );
      if (skuExists) {
        throw new InventoryValidationError("Já existe um produto com este SKU.");
      }
    }
    const current = this.state.products[index];
    const updated: Product = {
      ...current,
      ...input,
      id: current.id,
      updatedAt: new Date().toISOString(),
    };
    const products = [...this.state.products];
    products[index] = updated;
    this.state = { ...this.state, products };
    this.persist();
    this.emit();
  }

  deleteProduct(id: string): void {
    this.ensureHydrated();
    const hasMovements = this.state.movements.some((m) => m.productId === id);
    if (hasMovements) {
      throw new InventoryValidationError(
        "Não é possível excluir: existem movimentações vinculadas a este produto.",
      );
    }
    this.state = {
      ...this.state,
      products: this.state.products.filter((p) => p.id !== id),
    };
    this.persist();
    this.emit();
  }

  createMovement(input: CreateMovementInput): void {
    this.ensureHydrated();
    const productIndex = this.state.products.findIndex(
      (p) => p.id === input.productId,
    );
    if (productIndex === -1) {
      throw new InventoryValidationError("Produto não encontrado.");
    }
    const product = this.state.products[productIndex];
    validateMovement(product, input.type, input.quantity);
    const updatedProduct = applyMovementToProduct(
      product,
      input.type,
      input.quantity,
    );
    const movement: Movement = {
      id: generateId("m"),
      ...input,
      createdAt: new Date().toISOString(),
    };
    const products = [...this.state.products];
    products[productIndex] = updatedProduct;
    this.state = {
      products,
      movements: [movement, ...this.state.movements],
    };
    this.persist();
    this.emit();
  }

  resetToSeed(): void {
    this.ensureHydrated();
    this.state = cloneState(SEED_STATE);
    this.persist();
    this.emit();
  }
}