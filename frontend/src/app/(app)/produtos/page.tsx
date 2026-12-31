"use client";

import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ProductDetails } from "@/components/inventory/product-details";
import { ProductForm } from "@/components/inventory/product-form";
import { StockStatusBadge } from "@/components/inventory/stock-status-badge";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { getStockStatus, InventoryValidationError } from "@/domain/inventory/rules";
import type { Product, ProductCategory, StockStatus } from "@/domain/inventory/types";
import { PRODUCT_CATEGORIES } from "@/domain/inventory/types";
import { useInventory } from "@/hooks/use-inventory";
import type { ProductFormValues } from "@/lib/schemas";
import { formatCurrency, formatDateTime } from "@/lib/format";

type SortKey = "name" | "sku" | "quantity" | "unitCost" | "updatedAt";
type SortDir = "asc" | "desc";

const PAGE_SIZE = 10;

export default function ProdutosPage() {
  const { products, createProduct, updateProduct, deleteProduct } = useInventory();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<ProductCategory | "">("");
  const [statusFilter, setStatusFilter] = useState<StockStatus | "">("");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [viewing, setViewing] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [loading, setLoading] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = [...products];
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q),
      );
    }
    if (category) list = list.filter((p) => p.category === category);
    if (statusFilter) {
      list = list.filter(
        (p) => getStockStatus(p.quantity, p.minStock) === statusFilter,
      );
    }
    list.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const cmp =
        typeof av === "string" && typeof bv === "string"
          ? av.localeCompare(bv, "pt-BR")
          : Number(av) - Number(bv);
      return sortDir === "asc" ? cmp : -cmp;
    });
    return list;
  }, [products, search, category, statusFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  async function handleCreate(values: ProductFormValues) {
    setLoading(true);
    try {
      createProduct(values);
      toast.success("Produto cadastrado com sucesso.");
      setFormOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao salvar.");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdate(values: ProductFormValues) {
    if (!editing) return;
    setLoading(true);
    try {
      updateProduct(editing.id, values);
      toast.success("Produto atualizado.");
      setEditing(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao atualizar.");
    } finally {
      setLoading(false);
    }
  }

  function handleDelete() {
    if (!deleteTarget) return;
    setLoading(true);
    try {
      deleteProduct(deleteTarget.id);
      toast.success("Produto excluído.");
      setDeleteTarget(null);
    } catch (e) {
      const msg =
        e instanceof InventoryValidationError
          ? e.message
          : "Não foi possível excluir o produto.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  const sortIndicator = (key: SortKey) =>
    sortKey === key ? (sortDir === "asc" ? " ↑" : " ↓") : "";

  return (
    <>
      <PageHeader
        title="Catálogo de produtos"
        description="Gerencie SKU, estoque e custos com dados sincronizados em todas as telas."
        action={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="size-4" />
            Novo produto
          </Button>
        }
      />

      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              placeholder="Buscar por nome ou SKU..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <Select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as ProductCategory | "");
                setPage(1);
              }}
            >
              <option value="">Todas as categorias</option>
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as StockStatus | "");
                setPage(1);
              }}
            >
              <option value="">Todas as situações</option>
              <option value="normal">Normal</option>
              <option value="baixo">Baixo</option>
              <option value="esgotado">Esgotado</option>
            </Select>
          </div>

          {paginated.length === 0 ? (
            <EmptyState
              title="Nenhum produto encontrado"
              description="Ajuste os filtros ou cadastre um novo produto."
              action={
                <Button onClick={() => setFormOpen(true)}>
                  <Plus className="size-4" />
                  Novo produto
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-muted">
                    <th className="pb-2 font-medium">
                      <button type="button" onClick={() => toggleSort("name")}>
                        Nome{sortIndicator("name")}
                      </button>
                    </th>
                    <th className="pb-2 font-medium">
                      <button type="button" onClick={() => toggleSort("sku")}>
                        SKU{sortIndicator("sku")}
                      </button>
                    </th>
                    <th className="pb-2 font-medium">Categoria</th>
                    <th className="pb-2 font-medium">
                      <button type="button" onClick={() => toggleSort("quantity")}>
                        Qtd.{sortIndicator("quantity")}
                      </button>
                    </th>
                    <th className="pb-2 font-medium">Situação</th>
                    <th className="pb-2 font-medium">
                      <button type="button" onClick={() => toggleSort("unitCost")}>
                        Custo{sortIndicator("unitCost")}
                      </button>
                    </th>
                    <th className="pb-2 font-medium">
                      <button type="button" onClick={() => toggleSort("updatedAt")}>
                        Atualizado{sortIndicator("updatedAt")}
                      </button>
                    </th>
                    <th className="pb-2 text-right font-medium">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((p) => (
                    <tr key={p.id} className="border-b border-border/60 last:border-0">
                      <td className="py-2.5 font-medium">{p.name}</td>
                      <td className="py-2.5 font-mono text-xs">{p.sku}</td>
                      <td className="py-2.5">{p.category}</td>
                      <td className="py-2.5">{p.quantity}</td>
                      <td className="py-2.5">
                        <StockStatusBadge quantity={p.quantity} minStock={p.minStock} />
                      </td>
                      <td className="py-2.5">{formatCurrency(p.unitCost)}</td>
                      <td className="py-2.5 text-muted">{formatDateTime(p.updatedAt)}</td>
                      <td className="py-2.5">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => setViewing(p)} aria-label="Detalhes">
                            <Eye className="size-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setEditing(p)} aria-label="Editar">
                            <Pencil className="size-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(p)} aria-label="Excluir">
                            <Trash2 className="size-4 text-danger" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </CardContent>
      </Card>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Novo produto"
        description="Preencha os dados do item de estoque."
      >
        <ProductForm
          submitLabel="Cadastrar"
          onCancel={() => setFormOpen(false)}
          onSubmit={handleCreate}
          isLoading={loading}
        />
      </Modal>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Editar produto"
      >
        {editing ? (
          <ProductForm
            defaultValues={editing}
            submitLabel="Salvar alterações"
            onCancel={() => setEditing(null)}
            onSubmit={handleUpdate}
            isLoading={loading}
          />
        ) : null}
      </Modal>

      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title="Detalhes do produto"
        size="md"
      >
        {viewing ? <ProductDetails product={viewing} /> : null}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Excluir produto"
        description={`Confirma a exclusão de "${deleteTarget?.name}"? Produtos com movimentações não podem ser removidos.`}
        confirmLabel="Excluir"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        isLoading={loading}
      />
    </>
  );
}