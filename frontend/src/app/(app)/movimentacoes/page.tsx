"use client";

import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { MovementForm } from "@/components/inventory/movement-form";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import type { MovementType } from "@/domain/inventory/types";
import { useInventory } from "@/hooks/use-inventory";
import type { MovementFormValues } from "@/lib/schemas";
import { formatDateTime } from "@/lib/format";
import { InventoryValidationError } from "@/domain/inventory/rules";

export default function MovimentacoesPage() {
  const { products, movements, createMovement } = useInventory();
  const [productFilter, setProductFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState<MovementType | "">("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products],
  );

  const filtered = useMemo(() => {
    return movements
      .filter((m) => {
        if (productFilter && m.productId !== productFilter) return false;
        if (typeFilter && m.type !== typeFilter) return false;
        if (fromDate) {
          const from = new Date(fromDate);
          from.setHours(0, 0, 0, 0);
          if (new Date(m.createdAt) < from) return false;
        }
        if (toDate) {
          const to = new Date(toDate);
          to.setHours(23, 59, 59, 999);
          if (new Date(m.createdAt) > to) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
  }, [movements, productFilter, typeFilter, fromDate, toDate]);

  async function handleSubmit(values: MovementFormValues) {
    setLoading(true);
    try {
      createMovement(values);
      toast.success("Movimentação registrada com sucesso.");
      setModalOpen(false);
    } catch (e) {
      const msg =
        e instanceof InventoryValidationError
          ? e.message
          : "Não foi possível registrar a movimentação.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Histórico de movimentações"
        description="Entradas e saídas com impacto imediato no estoque e no dashboard."
        action={
          <Button onClick={() => setModalOpen(true)} disabled={products.length === 0}>
            <Plus className="size-4" />
            Nova movimentação
          </Button>
        }
      />

      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
            >
              <option value="">Todos os produtos</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as MovementType | "")}
            >
              <option value="">Todos os tipos</option>
              <option value="entrada">Entrada</option>
              <option value="saida">Saída</option>
            </Select>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label="Data inicial"
            />
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="Data final"
            />
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="Nenhuma movimentação encontrada"
              description="Registre uma entrada ou saída ou ajuste os filtros."
              action={
                <Button onClick={() => setModalOpen(true)}>
                  <Plus className="size-4" />
                  Nova movimentação
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-muted">
                    <th className="pb-2 font-medium">Data / hora</th>
                    <th className="pb-2 font-medium">Produto</th>
                    <th className="pb-2 font-medium">Tipo</th>
                    <th className="pb-2 font-medium">Quantidade</th>
                    <th className="pb-2 font-medium">Responsável</th>
                    <th className="pb-2 font-medium">Motivo</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((m) => (
                    <tr key={m.id} className="border-b border-border/60 last:border-0">
                      <td className="py-2.5 text-muted">{formatDateTime(m.createdAt)}</td>
                      <td className="py-2.5">{productMap.get(m.productId)?.name ?? "—"}</td>
                      <td className="py-2.5">
                        <Badge variant={m.type === "entrada" ? "success" : "warning"}>
                          {m.type === "entrada" ? "Entrada" : "Saída"}
                        </Badge>
                      </td>
                      <td className="py-2.5">{m.quantity}</td>
                      <td className="py-2.5">{m.responsible}</td>
                      <td className="py-2.5 text-muted">{m.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Registrar movimentação"
        description="As saídas são validadas contra o estoque disponível."
      >
        <MovementForm
          products={products}
          onCancel={() => setModalOpen(false)}
          onSubmit={handleSubmit}
          isLoading={loading}
        />
      </Modal>
    </>
  );
}