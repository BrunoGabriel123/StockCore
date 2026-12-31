"use client";

import { Toaster } from "sonner";
import { AuthProvider } from "@/providers/auth-provider";
import { InventoryProvider } from "@/providers/inventory-provider";
import { ThemeProvider } from "@/providers/theme-provider";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <InventoryProvider>
          {children}
          <Toaster position="top-right" richColors closeButton />
        </InventoryProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}