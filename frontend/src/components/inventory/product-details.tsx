import type { Product } from "@/domain/inventory/types";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { StockStatusBadge } from "@/components/inventory/stock-status-badge";

export function ProductDetails({ product }: { product: Product }) {
  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      <div>
        <dt className="text-xs text-muted">Nome</dt>
        <dd className="font-medium">{product.name}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted">SKU</dt>
        <dd className="font-mono text-sm">{product.sku}</dd>
      </div>
      <div className="sm:col-span-2">
        <dt className="text-xs text-muted">Descrição</dt>
        <dd className="text-sm">{product.description}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted">Categoria</dt>
        <dd>{product.category}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted">Situação</dt>
        <dd>
          <StockStatusBadge quantity={product.quantity} minStock={product.minStock} />
        </dd>
      </div>
      <div>
        <dt className="text-xs text-muted">Quantidade</dt>
        <dd>{product.quantity}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted">Estoque mínimo</dt>
        <dd>{product.minStock}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted">Custo unitário</dt>
        <dd>{formatCurrency(product.unitCost)}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted">Valor em estoque</dt>
        <dd>{formatCurrency(product.quantity * product.unitCost)}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted">Atualizado em</dt>
        <dd>{formatDateTime(product.updatedAt)}</dd>
      </div>
    </dl>
  );
}