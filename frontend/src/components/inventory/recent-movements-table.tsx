import type { Movement } from "@/domain/inventory/types";
import { formatDateTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export function RecentMovementsTable({
  movements,
}: {
  movements: Movement[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Últimas movimentações</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {movements.length === 0 ? (
          <EmptyState title="Sem movimentações recentes" />
        ) : (
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="pb-2 font-medium">Data</th>
                <th className="pb-2 font-medium">Produto</th>
                <th className="pb-2 font-medium">Tipo</th>
                <th className="pb-2 font-medium">Qtd.</th>
                <th className="pb-2 font-medium">Responsável</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((m) => (
                <tr key={m.id} className="border-b border-border/60 last:border-0">
                  <td className="py-2.5 text-muted">{formatDateTime(m.createdAt)}</td>
                  <td className="py-2.5">{m.productName ?? "—"}</td>
                  <td className="py-2.5">
                    <Badge variant={m.type === "entrada" ? "success" : "warning"}>
                      {m.type === "entrada" ? "Entrada" : "Saída"}
                    </Badge>
                  </td>
                  <td className="py-2.5">{m.quantity}</td>
                  <td className="py-2.5 text-muted">{m.responsible}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}
