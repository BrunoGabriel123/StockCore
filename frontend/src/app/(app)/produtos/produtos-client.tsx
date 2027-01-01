"use client";

import { Eye, Pencil, Plus, Settings2, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CategoryManager } from "@/components/inventory/category-manager";
import { ProductDetails } from "@/components/inventory/product-details";
import { ProductForm } from "@/components/inventory/product-form";
import { StockStatusBadge } from "@/components/inventory/stock-status-badge";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { Product, StockStatus } from "@/domain/inventory/types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useCategories } from "@/hooks/use-categories";
import {
  useCreateProduct,
  useInactivateProduct,
  useProductsList,
  useUpdateProduct,
} from "@/hooks/use-products";
import { ApiError } from "@/lib/api/errors";
import { Permission } from "@/lib/auth/permissions";
import { formatCurrency, formatDateTime } from "@/lib/format";
import type { ProductSortKey, SortDirection } from "@/lib/products-query";
import { useAuth } from "@/providers/auth-provider";
import type { ProductFormValues } from "@/lib/schemas";

const PAGE_SIZE = 10;

export default function ProdutosPage() {
  const { can } = useAuth();
  const canWriteProducts = can(Permission.PRODUCTS_WRITE);
  const canWriteCategories = can(Permission.CATEGORIES_WRITE);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [categoryId, setCategoryId] = useState("");
  const [statusFilter, setStatusFilter] = useState<StockStatus | "">("");
  const [productStatus, setProductStatus] = useState<"ACTIVE" | "INACTIVE" | "">(
    "ACTIVE",
  );
  const [sortKey, setSortKey] = useState<ProductSortKey>("name");
  const [sortDir, setSortDir] = useState<SortDirection>("asc");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [viewing, setViewing] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  const { data: categories = [] } = useCategories();
  const productsQuery = useProductsList({
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch,
    categoryId: categoryId || undefined,
    stockSituation: statusFilter || undefined,
    status: productStatus === "" ? "ALL" : productStatus,
    sortBy: sortKey,
    sortOrder: sortDir,
  });
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const inactivateProduct = useInactivateProduct();

  const products = productsQuery.data?.data ?? [];
  const pageCount = productsQuery.data?.meta.totalPages ?? 1;

  function toggleSort(key: ProductSortKey) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
    setPage(1);
  }

  async function handleCreate(values: ProductFormValues) {
    try {
      await createProduct.mutateAsync({
        name: values.name,
        sku: values.sku,
        description: values.description,
        categoryId: values.categoryId,
        minStock: values.minStock,
        unitCost: values.unitCost,
        initialQuantity: values.initialQuantity,
      });
      toast.success("Produto cadastrado com sucesso.");
      setFormOpen(false);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Erro ao salvar.");
    }
  }

  async function handleUpdate(values: ProductFormValues) {
    if (!editing) return;
    try {
      await updateProduct.mutateAsync({
        id: editing.id,
        payload: {
          name: values.name,
          sku: values.sku,
          description: values.description,
          categoryId: values.categoryId,
          minStock: values.minStock,
          unitCost: values.unitCost,
        },
      });
      toast.success("Produto atualizado.");
      setEditing(null);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Erro ao atualizar.");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const result = await inactivateProduct.mutateAsync(deleteTarget.id);
      toast.success(
        result.status === "INACTIVE"
          ? "Produto inativado. O histórico foi preservado."
          : "Produto excluído.",
      );
      setDeleteTarget(null);
    } catch (e) {
      toast.error(
        e instanceof ApiError
          ? e.message
          : "Não foi possível inativar o produto.",
      );
    }
  }

  const sortIndicator = (key: ProductSortKey) =>
    sortKey === key ? (sortDir === "asc" ? " ↑" : " ↓") : "";

  const mutating =
    createProduct.isPending ||
    updateProduct.isPending ||
    inactivateProduct.isPending;

  return (
    <>
      <PageHeader
        title="Catálogo de produtos"
        description="Gerencie SKU, estoque e custos com dados persistidos no PostgreSQL."
        action={
          <div className="flex gap-2">
            {canWriteCategories ? (
              <Button variant="secondary" onClick={() => setCategoriesOpen(true)}>
                <Settings2 className="size-4" />
                Categorias
              </Button>
            ) : null}
            {canWriteProducts ? (
              <Button
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="size-4" />
                Novo produto
              </Button>
            ) : null}
          </div>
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
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Todas as categorias</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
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
            <Select
              value={productStatus}
              onChange={(e) => {
                setProductStatus(e.target.value as "ACTIVE" | "INACTIVE" | "");
                setPage(1);
              }}
            >
              <option value="ACTIVE">Ativos</option>
              <option value="INACTIVE">Inativos</option>
              <option value="">Todos</option>
            </Select>
          </div>

          {productsQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 rounded-lg" />
              ))}
            </div>
          ) : productsQuery.isError ? (
            <ErrorState
              description={
                productsQuery.error instanceof ApiError
                  ? productsQuery.error.message
                  : "Falha ao carregar produtos."
              }
              onRetry={() => void productsQuery.refetch()}
            />
          ) : products.length === 0 ? (
            <EmptyState
              title="Nenhum produto encontrado"
              description="Ajuste os filtros ou cadastre um novo produto."
              action={
                canWriteProducts ? (
                  <Button onClick={() => setFormOpen(true)}>
                    <Plus className="size-4" />
                    Novo produto
                  </Button>
                ) : undefined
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
                  {products.map((p) => (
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
                          {canWriteProducts ? (
                            <>
                              <Button variant="ghost" size="sm" onClick={() => setEditing(p)} aria-label="Editar">
                                <Pencil className="size-4" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(p)} aria-label="Inativar">
                                <Trash2 className="size-4 text-danger" />
                              </Button>
                            </>
                          ) : null}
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
            totalPages={pageCount}
            onPageChange={setPage}
          />
        </CardContent>
      </Card>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Novo produto"
        description="O estoque inicial é registrado como movimentação de entrada."
      >
        <ProductForm
          categories={categories}
          mode="create"
          submitLabel="Cadastrar"
          onCancel={() => setFormOpen(false)}
          onSubmit={handleCreate}
          isLoading={mutating}
        />
      </Modal>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Editar produto"
      >
        {editing ? (
          <ProductForm
            categories={categories}
            mode="edit"
            defaultValues={editing}
            submitLabel="Salvar alterações"
            onCancel={() => setEditing(null)}
            onSubmit={handleUpdate}
            isLoading={mutating}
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

      <Modal
        open={categoriesOpen}
        onClose={() => setCategoriesOpen(false)}
        title="Categorias"
        description="Cadastre e remova categorias utilizadas nos produtos."
      >
        <CategoryManager />
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Inativar produto"
        description={`Confirma a inativação de "${deleteTarget?.name}"? Produtos com histórico serão preservados como inativos.`}
        confirmLabel="Inativar"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        isLoading={mutating}
      />
    </>
  );
}
