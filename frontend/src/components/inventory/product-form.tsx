"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PRODUCT_CATEGORIES } from "@/domain/inventory/types";
import type { Product } from "@/domain/inventory/types";
import { productSchema, type ProductFormValues } from "@/lib/schemas";

interface ProductFormProps {
  defaultValues?: Partial<Product>;
  onSubmit: (values: ProductFormValues) => void | Promise<void>;
  onCancel: () => void;
  submitLabel: string;
  isLoading?: boolean;
}

export function ProductForm({
  defaultValues,
  onSubmit,
  onCancel,
  submitLabel,
  isLoading,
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
      category: defaultValues?.category ?? "Outros",
      quantity: defaultValues?.quantity ?? 0,
      minStock: defaultValues?.minStock ?? 0,
      unitCost: defaultValues?.unitCost ?? 0,
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
          <Label htmlFor="category">Categoria</Label>
          <Select id="category" {...register("category")}>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="description">Descrição</Label>
          <Textarea id="description" {...register("description")} />
          {errors.description ? (
            <p className="text-xs text-danger">{errors.description.message}</p>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="quantity">Quantidade</Label>
          <Input
            id="quantity"
            type="number"
            min={0}
            step={1}
            {...register("quantity", { valueAsNumber: true })}
          />
          {errors.quantity ? (
            <p className="text-xs text-danger">{errors.quantity.message}</p>
          ) : null}
        </div>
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