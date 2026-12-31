"use client";

import { createContext, useContext, useMemo } from "react";
import { getInventoryRepository } from "@/services/inventory";
import type { InventoryRepository } from "@/services/inventory/inventory-repository";

const InventoryContext = createContext<InventoryRepository | null>(null);

export function InventoryProvider({ children }: { children: React.ReactNode }) {
  const repository = useMemo(() => getInventoryRepository(), []);
  return (
    <InventoryContext.Provider value={repository}>
      {children}
    </InventoryContext.Provider>
  );
}

export function useInventoryRepository(): InventoryRepository {
  const ctx = useContext(InventoryContext);
  if (!ctx) {
    throw new Error("useInventoryRepository must be used within InventoryProvider");
  }
  return ctx;
}