import Link from "next/link";
import type { Product } from "@/domain/inventory/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StockStatusBadge } from "@/components/inventory/stock-status-badge";
import { EmptyState } from "@/components/ui/empty-state";

export function AlertsList({ alerts }: { alerts: Product[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Alertas de estoque crítico</CardTitle>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <EmptyState
            title="Nenhum alerta no momento"
            description="Todos os produtos estão com estoque adequado."
          />
        ) : (
          <ul className="divide-y divide-border">
            {alerts.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-3 first:pt-0">
                <div className="min-w-0">
                  <Link
                    href="/produtos"
                    className="font-medium text-foreground hover:text-accent"
                  >
                    {p.name}
                  </Link>
                  <p className="text-xs text-muted">
                    {p.quantity} un. · mín. {p.minStock}
                  </p>
                </div>
                <StockStatusBadge quantity={p.quantity} minStock={p.minStock} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}