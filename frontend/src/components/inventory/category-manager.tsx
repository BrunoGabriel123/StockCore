"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api/errors";
import {
  useCategories,
  useCreateCategory,
  useDeleteCategory,
} from "@/hooks/use-categories";

export function CategoryManager() {
  const { data: categories = [], isLoading } = useCategories();
  const createCategory = useCreateCategory();
  const deleteCategory = useDeleteCategory();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Informe o nome da categoria.");
      return;
    }
    try {
      await createCategory.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined,
      });
      toast.success("Categoria cadastrada.");
      setName("");
      setDescription("");
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Erro ao criar categoria.",
      );
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteCategory.mutateAsync(id);
      toast.success("Categoria excluída.");
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Não foi possível excluir a categoria.",
      );
    }
  }

  return (
    <div className="space-y-4">
      <form method="post" onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="category-name">Nome</Label>
          <Input
            id="category-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nova categoria"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="category-description">Descrição</Label>
          <Input
            id="category-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Opcional"
          />
        </div>
        <div className="sm:col-span-2 flex justify-end">
          <Button type="submit" isLoading={createCategory.isPending}>
            Adicionar categoria
          </Button>
        </div>
      </form>

      {isLoading ? (
        <p className="text-sm text-muted">Carregando categorias…</p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {categories.map((category) => (
            <li
              key={category.id}
              className="flex items-center justify-between gap-3 px-3 py-2"
            >
              <div>
                <p className="text-sm font-medium">{category.name}</p>
                {category.description ? (
                  <p className="text-xs text-muted">{category.description}</p>
                ) : null}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void handleDelete(category.id)}
                isLoading={deleteCategory.isPending}
              >
                Excluir
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
