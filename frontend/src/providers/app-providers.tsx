"use client";

import { Toaster } from "sonner";
import { InventoryProvider } from "@/providers/inventory-provider";
import { ThemeProvider } from "@/providers/theme-provider";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <InventoryProvider>
        {children}
        <Toaster position="top-right" richColors closeButton />
      </InventoryProvider>
    </ThemeProvider>
  );
}