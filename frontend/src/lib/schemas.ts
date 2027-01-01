import { z } from "zod";

export const productSchema = z.object({
  name: z.string().min(2, "Informe o nome do produto."),
  sku: z.string().min(2, "Informe o SKU."),
  description: z.string().min(1, "Informe a descrição."),
  categoryId: z.string().min(1, "Selecione a categoria."),
  initialQuantity: z
    .number({ error: "Quantidade inválida." })
    .min(0, "Quantidade inválida."),
  minStock: z
    .number({ error: "Estoque mínimo inválido." })
    .min(0, "Estoque mínimo inválido."),
  unitCost: z
    .number({ error: "Custo unitário inválido." })
    .min(0, "Custo unitário inválido."),
});

export type ProductFormValues = z.infer<typeof productSchema>;

export const movementSchema = z.object({
  productId: z.string().min(1, "Selecione um produto."),
  type: z.enum(["entrada", "saida"]),
  quantity: z
    .number({ error: "Quantidade inválida." })
    .min(1, "Quantidade deve ser maior que zero."),
  reason: z.string().min(2, "Informe o motivo."),
});

export type MovementFormValues = z.infer<typeof movementSchema>;

export const categorySchema = z.object({
  name: z.string().min(2, "Informe o nome da categoria."),
  description: z.string().optional(),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;
