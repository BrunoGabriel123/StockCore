"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { Product } from "@/domain/inventory/types";
import { movementSchema, type MovementFormValues } from "@/lib/schemas";

interface MovementFormProps {
  products: Product[];
  responsibleName?: string;
  onSubmit: (values: MovementFormValues) => void | Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export function MovementForm({
  products,
  responsibleName,
  onSubmit,
  onCancel,
  isLoading,
}: MovementFormProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<MovementFormValues>({
    resolver: zodResolver(movementSchema),
    defaultValues: {
      productId: products[0]?.id ?? "",
      type: "entrada",
      quantity: 1,
      reason: "",
    },
  });

  const productId = useWatch({ control, name: "productId" });
  const selected = products.find((p) => p.id === productId);

  return (
    <form method="post" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="productId">Produto</Label>
        <Select id="productId" {...register("productId")}>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} — estoque: {p.quantity}
            </option>
          ))}
        </Select>
        {selected ? (
          <p className="text-xs text-muted">
            Disponível: {selected.quantity} un. · SKU {selected.sku}
          </p>
        ) : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="type">Tipo</Label>
          <Select id="type" {...register("type")}>
            <option value="entrada">Entrada</option>
            <option value="saida">Saída</option>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="quantity">Quantidade</Label>
          <Input
            id="quantity"
            type="number"
            min={1}
            {...register("quantity", { valueAsNumber: true })}
          />
          {errors.quantity ? (
            <p className="text-xs text-danger">{errors.quantity.message}</p>
          ) : null}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="responsible">Responsável</Label>
        <Input
          id="responsible"
          value={responsibleName ?? ""}
          readOnly
          disabled
        />
        <p className="text-xs text-muted">
          Identificado automaticamente pelo usuário autenticado.
        </p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="reason">Motivo</Label>
        <Textarea id="reason" {...register("reason")} />
        {errors.reason ? (
          <p className="text-xs text-danger">{errors.reason.message}</p>
        ) : null}
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" isLoading={isLoading} disabled={isLoading}>
          Registrar movimentação
        </Button>
      </div>
    </form>
  );
}
