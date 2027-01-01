export type MovementType = "entrada" | "saida";

export type StockStatus = "normal" | "baixo" | "esgotado";

export type ProductStatus = "ACTIVE" | "INACTIVE";

export interface Product {
  id: string;
  name: string;
  sku: string;
  description: string;
  category: string;
  categoryId: string;
  quantity: number;
  minStock: number;
  unitCost: number;
  status: ProductStatus;
  updatedAt: string;
}

export interface Movement {
  id: string;
  productId: string;
  productName?: string;
  type: MovementType;
  quantity: number;
  reason: string;
  responsible: string;
  createdAt: string;
  balanceBefore: number;
  balanceAfter: number;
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
