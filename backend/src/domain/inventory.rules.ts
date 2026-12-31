export type ApiMovementType = 'entrada' | 'saida';

export type StockSituation = 'normal' | 'baixo' | 'esgotado';

export function getStockSituation(quantity: number, minStock: number): StockSituation {
  if (quantity <= 0) return 'esgotado';
  if (quantity <= minStock) return 'baixo';
  return 'normal';
}

export function assertPositiveQuantity(quantity: number): void {
  if (quantity <= 0) {
    throw new Error('A quantidade deve ser maior que zero.');
  }
}

export function assertSufficientStock(available: number, requested: number): void {
  if (requested > available) {
    throw new Error(`Saída inválida: estoque disponível é ${available} unidade(s).`);
  }
}