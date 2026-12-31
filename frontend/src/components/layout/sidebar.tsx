"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  LayoutDashboard,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { MAIN_NAV } from "@/lib/navigation";
import { Button } from "@/components/ui/button";

const icons: Record<string, React.ReactNode> = {
  "/": <LayoutDashboard className="size-5 shrink-0" />,
  "/produtos": <Package className="size-5 shrink-0" />,
  "/movimentacoes": <ArrowLeftRight className="size-5 shrink-0" />,
};

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapsed,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();

  const nav = (
    <>
      <div
        className={cn(
          "flex h-14 items-center border-b border-white/10 px-4",
          collapsed ? "justify-center" : "justify-between",
        )}
      >
        {!collapsed ? (
          <span className="text-lg font-semibold tracking-tight text-sidebar-foreground">
            Stock<span className="text-sidebar-accent">Core</span>
          </span>
        ) : (
          <span className="text-lg font-bold text-sidebar-accent">SC</span>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="hidden text-sidebar-foreground hover:bg-white/10 lg:inline-flex"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
        >
          {collapsed ? (
            <PanelLeftOpen className="size-4" />
          ) : (
            <PanelLeftClose className="size-4" />
          )}
        </Button>
      </div>
      <nav className="flex flex-1 flex-col gap-1 p-3">
        {MAIN_NAV.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-accent/20 text-sidebar-accent"
                  : "text-sidebar-muted hover:bg-white/5 hover:text-sidebar-foreground",
                collapsed && "justify-center px-2",
              )}
              title={collapsed ? item.label : undefined}
            >
              {icons[item.href]}
              {!collapsed ? item.label : null}
            </Link>
          );
        })}
      </nav>
    </>
  );

  return (
    <>
      {mobileOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          aria-label="Fechar menu"
          onClick={onCloseMobile}
        />
      ) : null}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-sidebar transition-transform lg:static lg:translate-x-0",
          collapsed && "lg:w-[72px]",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
      >
        {nav}
      </aside>
    </>
  );
}