export function getStockStatus(currentStock: number, minimumStock: number): 'OUT_OF_STOCK' | 'LOW_STOCK' | 'HEALTHY' {
  if (currentStock <= 0) return 'OUT_OF_STOCK';
  if (currentStock <= minimumStock) return 'LOW_STOCK';
  return 'HEALTHY';
}

export function decimalToNumber(value: { toString(): string } | number | string): number {
  return Number(value);
}
