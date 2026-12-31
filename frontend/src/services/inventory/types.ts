import type { MovementType, ProductCategory } from "@/domain/inventory/types";

export interface CreateProductInput {
  name: string;
  sku: string;
  description: string;
  category: ProductCategory;
  quantity: number;
  minStock: number;
  unitCost: number;
}

export type UpdateProductInput = Partial<CreateProductInput>;

export interface CreateMovementInput {
  productId: string;
  type: MovementType;
  quantity: number;
  reason: string;
  responsible: string;
}