"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { useIsClient } from "@/hooks/use-is-client";
import { computeDashboardMetrics } from "@/domain/inventory/rules";
import type { InventoryState } from "@/domain/inventory/types";
import { useInventoryRepository } from "@/providers/inventory-provider";
import type {
  CreateMovementInput,
  CreateProductInput,
  UpdateProductInput,
} from "@/services/inventory/types";

function useInventoryState(): InventoryState {
  const repo = useInventoryRepository();
  const subscribe = useCallback(
    (onStoreChange: () => void) => repo.subscribe(onStoreChange),
    [repo],
  );
  const getSnapshot = useCallback(() => repo.getState(), [repo]);
  const getServerSnapshot = useCallback(
    () => repo.getState(),
    [repo],
  );
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useInventory() {
  const repo = useInventoryRepository();
  const state = useInventoryState();

  return {
    products: state.products,
    movements: state.movements,
    createProduct: (input: CreateProductInput) => repo.createProduct(input),
    updateProduct: (id: string, input: UpdateProductInput) =>
      repo.updateProduct(id, input),
    deleteProduct: (id: string) => repo.deleteProduct(id),
    createMovement: (input: CreateMovementInput) => repo.createMovement(input),
  };
}

export function useProducts() {
  const { products } = useInventory();
  return products;
}

export function useMovements() {
  const { movements } = useInventory();
  return movements;
}

export function useDashboardMetrics() {
  const isClient = useIsClient();
  const state = useInventoryState();

  return useMemo(() => {
    if (!isClient) return null;
    return computeDashboardMetrics(
      state.products,
      state.movements,
      new Date(),
    );
  }, [isClient, state.products, state.movements]);
}

export function useInventoryHydrated(): boolean {
  const repo = useInventoryRepository();
  const subscribe = useCallback(
    (onStoreChange: () => void) => repo.subscribe(onStoreChange),
    [repo],
  );
  const getSnapshot = useCallback(() => {
    repo.getState();
    return true;
  }, [repo]);
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}