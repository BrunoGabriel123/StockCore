import type { InventoryState } from "@/domain/inventory/types";
import type {
  CreateMovementInput,
  CreateProductInput,
  UpdateProductInput,
} from "./types";

export type InventoryListener = () => void;

export interface InventoryRepository {
  getState(): InventoryState;
  subscribe(listener: InventoryListener): () => void;
  createProduct(input: CreateProductInput): void;
  updateProduct(id: string, input: UpdateProductInput): void;
  deleteProduct(id: string): void;
  createMovement(input: CreateMovementInput): void;
  resetToSeed(): void;
}