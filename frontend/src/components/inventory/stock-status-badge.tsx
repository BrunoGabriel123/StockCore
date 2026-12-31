import { getStockStatus } from "@/domain/inventory/rules";
import { Badge } from "@/components/ui/badge";

const labels = {
  normal: "Normal",
  baixo: "Baixo",
  esgotado: "Esgotado",
} as const;

const variants = {
  normal: "success",
  baixo: "warning",
  esgotado: "danger",
} as const;

export function StockStatusBadge({
  quantity,
  minStock,
}: {
  quantity: number;
  minStock: number;
}) {
  const status = getStockStatus(quantity, minStock);
  return (
    <Badge variant={variants[status]}>{labels[status]}</Badge>
  );
}