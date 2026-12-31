export const PRODUCT_CATEGORIES = [
  "Eletrônicos",
  "Alimentos",
  "Limpeza",
  "Vestuário",
  "Outros",
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export type MovementType = "entrada" | "saida";

export type StockStatus = "normal" | "baixo" | "esgotado";

export interface Product {
  id: string;
  name: string;
  sku: string;
  description: string;
  category: ProductCategory;
  quantity: number;
  minStock: number;
  unitCost: number;
  updatedAt: string;
}

export interface Movement {
  id: string;
  productId: string;
  type: MovementType;
  quantity: number;
  reason: string;
  responsible: string;
  createdAt: string;
}

export interface InventoryState {
  products: Product[];
  movements: Movement[];
}

export interface DashboardMetrics {
  totalProducts: number;
  stockValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  movementsThisMonth: number;
  entriesVsExitsByDay: { date: string; entrada: number; saida: number }[];
  productsByCategory: { category: string; count: number }[];
  recentMovements: Movement[];
  criticalAlerts: Product[];
}