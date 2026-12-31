import type {
  DashboardMetrics,
  Movement,
  MovementType,
  Product,
  StockStatus,
} from "./types";

export function getStockStatus(quantity: number, minStock: number): StockStatus {
  if (quantity <= 0) return "esgotado";
  if (quantity <= minStock) return "baixo";
  return "normal";
}

export class InventoryValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InventoryValidationError";
  }
}

export function validateMovement(
  product: Product,
  type: MovementType,
  quantity: number,
): void {
  if (quantity <= 0) {
    throw new InventoryValidationError("A quantidade deve ser maior que zero.");
  }
  if (type === "saida" && quantity > product.quantity) {
    throw new InventoryValidationError(
      `Saída inválida: estoque disponível é ${product.quantity} unidade(s).`,
    );
  }
}

export function applyMovementToProduct(
  product: Product,
  type: MovementType,
  quantity: number,
): Product {
  const delta = type === "entrada" ? quantity : -quantity;
  return {
    ...product,
    quantity: Math.max(0, product.quantity + delta),
    updatedAt: new Date().toISOString(),
  };
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

function isInMonth(iso: string, reference: Date): boolean {
  const d = new Date(iso);
  return d >= startOfMonth(reference) && d <= endOfMonth(reference);
}

export function computeDashboardMetrics(
  products: Product[],
  movements: Movement[],
  referenceDate: Date,
): DashboardMetrics {
  const lowStockCount = products.filter(
    (p) => getStockStatus(p.quantity, p.minStock) === "baixo",
  ).length;
  const outOfStockCount = products.filter((p) => p.quantity <= 0).length;
  const stockValue = products.reduce(
    (sum, p) => sum + p.quantity * p.unitCost,
    0,
  );

  const monthMovements = movements.filter((m) =>
    isInMonth(m.createdAt, referenceDate),
  );

  const daysInMonth = endOfMonth(referenceDate).getDate();
  const entriesVsExitsByDay: DashboardMetrics["entriesVsExitsByDay"] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const label = `${String(day).padStart(2, "0")}`;
    const dayMovements = monthMovements.filter((m) => {
      const d = new Date(m.createdAt);
      return d.getDate() === day;
    });
    entriesVsExitsByDay.push({
      date: label,
      entrada: dayMovements
        .filter((m) => m.type === "entrada")
        .reduce((s, m) => s + m.quantity, 0),
      saida: dayMovements
        .filter((m) => m.type === "saida")
        .reduce((s, m) => s + m.quantity, 0),
    });
  }

  const categoryMap = new Map<string, number>();
  for (const p of products) {
    categoryMap.set(p.category, (categoryMap.get(p.category) ?? 0) + 1);
  }
  const productsByCategory = [...categoryMap.entries()].map(([category, count]) => ({
    category,
    count,
  }));

  const recentMovements = [...movements]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 8);

  const criticalAlerts = [...products]
    .filter((p) => {
      const s = getStockStatus(p.quantity, p.minStock);
      return s === "esgotado" || s === "baixo";
    })
    .sort((a, b) => a.quantity - b.quantity);

  return {
    totalProducts: products.length,
    stockValue,
    lowStockCount,
    outOfStockCount,
    movementsThisMonth: monthMovements.length,
    entriesVsExitsByDay,
    productsByCategory,
    recentMovements,
    criticalAlerts,
  };
}