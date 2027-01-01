"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { Product } from "@/domain/inventory/types";
import type { Category } from "@/services/categories/categories.service";
import { productSchema, type ProductFormValues } from "@/lib/schemas";

interface ProductFormProps {
  categories: Category[];
  defaultValues?: Partial<Product>;
  onSubmit: (values: ProductFormValues) => void | Promise<void>;
  onCancel: () => void;
  submitLabel: string;
  isLoading?: boolean;
  mode?: "create" | "edit";
}

export function ProductForm({
  categories,
  defaultValues,
  onSubmit,
  onCancel,
  submitLabel,
  isLoading,
  mode = "create",
}: ProductFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: defaultValues?.name ?? "",
      sku: defaultValues?.sku ?? "",
      description: defaultValues?.description ?? "",
      categoryId: defaultValues?.categoryId ?? categories[0]?.id ?? "",
      initialQuantity: defaultValues?.quantity ?? 0,
      minStock: defaultValues?.minStock ?? 0,
      unitCost: defaultValues?.unitCost ?? 0,
    },
  });

  return (
    <form method="post" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="name">Nome</Label>
          <Input id="name" {...register("name")} />
          {errors.name ? (
            <p className="text-xs text-danger">{errors.name.message}</p>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sku">SKU</Label>
          <Input id="sku" {...register("sku")} />
          {errors.sku ? (
            <p className="text-xs text-danger">{errors.sku.message}</p>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="categoryId">Categoria</Label>
          <Select id="categoryId" {...register("categoryId")}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          {errors.categoryId ? (
            <p className="text-xs text-danger">{errors.categoryId.message}</p>
          ) : null}
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="description">Descrição</Label>
          <Textarea id="description" {...register("description")} />
          {errors.description ? (
            <p className="text-xs text-danger">{errors.description.message}</p>
          ) : null}
        </div>
        {mode === "create" ? (
          <div className="space-y-1.5">
            <Label htmlFor="initialQuantity">Estoque inicial</Label>
            <Input
              id="initialQuantity"
              type="number"
              min={0}
              step={1}
              {...register("initialQuantity", { valueAsNumber: true })}
            />
            <p className="text-xs text-muted">
              Registrado como movimentação de entrada.
            </p>
            {errors.initialQuantity ? (
              <p className="text-xs text-danger">
                {errors.initialQuantity.message}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="quantity">Saldo atual</Label>
            <Input
              id="quantity"
              type="number"
              value={defaultValues?.quantity ?? 0}
              disabled
              readOnly
            />
            <p className="text-xs text-muted">
              O saldo só é alterado por movimentações.
            </p>
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="minStock">Estoque mínimo</Label>
          <Input
            id="minStock"
            type="number"
            min={0}
            step={1}
            {...register("minStock", { valueAsNumber: true })}
          />
          {errors.minStock ? (
            <p className="text-xs text-danger">{errors.minStock.message}</p>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="unitCost">Custo unitário (R$)</Label>
          <Input
            id="unitCost"
            type="number"
            min={0}
            step="0.01"
            {...register("unitCost", { valueAsNumber: true })}
          />
          {errors.unitCost ? (
            <p className="text-xs text-danger">{errors.unitCost.message}</p>
          ) : null}
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" isLoading={isLoading}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
