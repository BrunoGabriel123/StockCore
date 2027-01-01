"use client";

import { Eye, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { MovementForm } from "@/components/inventory/movement-form";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { Movement, MovementType } from "@/domain/inventory/types";
import { useCreateMovement, useMovementsList } from "@/hooks/use-movements";
import { useProductsList } from "@/hooks/use-products";
import { ApiError } from "@/lib/api/errors";
import { Permission } from "@/lib/auth/permissions";
import { formatDateTime } from "@/lib/format";
import { useAuth } from "@/providers/auth-provider";
import type { MovementFormValues } from "@/lib/schemas";

const PAGE_SIZE = 10;

function toIsoStart(date: string): string | undefined {
  if (!date) return undefined;
  return new Date(`${date}T00:00:00`).toISOString();
}

function toIsoEnd(date: string): string | undefined {
  if (!date) return undefined;
  return new Date(`${date}T23:59:59.999`).toISOString();
}

export default function MovimentacoesPage() {
  const { user, can } = useAuth();
  const canWrite = can(Permission.MOVEMENTS_WRITE);
  const [productFilter, setProductFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState<MovementType | "">("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [viewing, setViewing] = useState<Movement | null>(null);

  const productsQuery = useProductsList({ page: 1, limit: 100, status: "ACTIVE" });
  const movementsQuery = useMovementsList({
    page,
    limit: PAGE_SIZE,
    productId: productFilter || undefined,
    type: typeFilter || undefined,
    from: toIsoStart(fromDate),
    to: toIsoEnd(toDate),
  });
  const createMovement = useCreateMovement();

  const products = productsQuery.data?.data ?? [];
  const movements = movementsQuery.data?.data ?? [];
  const pageCount = movementsQuery.data?.meta.totalPages ?? 1;

  async function handleSubmit(values: MovementFormValues) {
    try {
      await createMovement.mutateAsync({
        productId: values.productId,
        type: values.type,
        quantity: values.quantity,
        reason: values.reason,
      });
      toast.success("Movimentação registrada com sucesso.");
      setModalOpen(false);
    } catch (e) {
      toast.error(
        e instanceof ApiError
          ? e.message
          : "Não foi possível registrar a movimentação.",
      );
    }
  }

  return (
    <>
      <PageHeader
        title="Histórico de movimentações"
        description="Entradas e saídas persistidas no banco, com impacto imediato no estoque."
        action={
          canWrite ? (
            <Button
              onClick={() => setModalOpen(true)}
              disabled={products.length === 0}
            >
              <Plus className="size-4" />
              Nova movimentação
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              value={productFilter}
              onChange={(e) => {
                setProductFilter(e.target.value);
                setPage(1);
              }}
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
              onChange={(e) => {
                setTypeFilter(e.target.value as MovementType | "");
                setPage(1);
              }}
            >
              <option value="">Todos os tipos</option>
              <option value="entrada">Entrada</option>
              <option value="saida">Saída</option>
            </Select>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              aria-label="Data inicial"
            />
            <Input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              aria-label="Data final"
            />
          </div>

          {movementsQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 rounded-lg" />
              ))}
            </div>
          ) : movementsQuery.isError ? (
            <ErrorState
              description={
                movementsQuery.error instanceof ApiError
                  ? movementsQuery.error.message
                  : "Falha ao carregar movimentações."
              }
              onRetry={() => void movementsQuery.refetch()}
            />
          ) : movements.length === 0 ? (
            <EmptyState
              title="Nenhuma movimentação encontrada"
              description="Registre uma entrada ou saída ou ajuste os filtros."
              action={
                canWrite ? (
                  <Button onClick={() => setModalOpen(true)}>
                    <Plus className="size-4" />
                    Nova movimentação
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-muted">
                    <th className="pb-2 font-medium">Data / hora</th>
                    <th className="pb-2 font-medium">Produto</th>
                    <th className="pb-2 font-medium">Tipo</th>
                    <th className="pb-2 font-medium">Quantidade</th>
                    <th className="pb-2 font-medium">Saldo ant. / post.</th>
                    <th className="pb-2 font-medium">Responsável</th>
                    <th className="pb-2 font-medium">Motivo</th>
                    <th className="pb-2 text-right font-medium">Detalhes</th>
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
                      <td className="py-2.5 tabular-nums">
                        {m.balanceBefore} → {m.balanceAfter}
                      </td>
                      <td className="py-2.5">{m.responsible}</td>
                      <td className="py-2.5 text-muted">{m.reason}</td>
                      <td className="py-2.5 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label="Detalhes da movimentação"
                          onClick={() => setViewing(m)}
                        >
                          <Eye className="size-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            page={page}
            totalPages={pageCount}
            onPageChange={setPage}
          />
        </CardContent>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Registrar movimentação"
        description="As saídas são validadas contra o estoque confirmado pelo servidor."
      >
        <MovementForm
          products={products}
          responsibleName={user?.name}
          onCancel={() => setModalOpen(false)}
          onSubmit={handleSubmit}
          isLoading={createMovement.isPending}
        />
      </Modal>

      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title="Detalhes da movimentação"
        size="md"
      >
        {viewing ? (
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted">Data / hora</dt>
              <dd>{formatDateTime(viewing.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Produto</dt>
              <dd>{viewing.productName ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Tipo</dt>
              <dd>{viewing.type === "entrada" ? "Entrada" : "Saída"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Quantidade</dt>
              <dd>{viewing.quantity}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Saldo anterior</dt>
              <dd>{viewing.balanceBefore}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Saldo posterior</dt>
              <dd>{viewing.balanceAfter}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Responsável</dt>
              <dd>{viewing.responsible}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-muted">Motivo</dt>
              <dd>{viewing.reason}</dd>
            </div>
          </dl>
        ) : null}
      </Modal>
    </>
  );
}
