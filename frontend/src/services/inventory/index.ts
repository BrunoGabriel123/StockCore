import type { InventoryRepository } from "./inventory-repository";
import { LocalStorageInventoryRepository } from "./local-storage-repository";

let instance: InventoryRepository | null = null;

export function getInventoryRepository(): InventoryRepository {
  if (!instance) {
    instance = new LocalStorageInventoryRepository();
  }
  return instance;
}

export type { InventoryRepository } from "./inventory-repository";
export type {
  CreateMovementInput,
  CreateProductInput,
  UpdateProductInput,
} from "./types";