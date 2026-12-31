import type { Movement, MovementType } from "@/domain/inventory/types";

export interface MovementQueryParams {
  productId?: string;
  type?: MovementType | "";
  fromDate?: string;
  toDate?: string;
}

export function queryMovements(
  movements: Movement[],
  { productId = "", type = "", fromDate = "", toDate = "" }: MovementQueryParams,
): Movement[] {
  return movements
    .filter((m) => {
      if (productId && m.productId !== productId) return false;
      if (type && m.type !== type) return false;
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
}