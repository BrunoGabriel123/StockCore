"use client";

import { LogOut, Menu, Moon, Sun } from "lucide-react";
import { usePathname } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Button } from "@/components/ui/button";
import { getPageTitle } from "@/lib/navigation";
import { useAuth } from "@/providers/auth-provider";
import { useTheme } from "@/providers/theme-provider";

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

export function Header({ onOpenMobileMenu }: HeaderProps) {
  const pathname = usePathname();
  const { theme, toggleTheme, mounted } = useTheme();
  const { user, logout } = useAuth();
  const title = getPageTitle(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          className="lg:hidden"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menu"
        >
          <Menu className="size-5" />
        </Button>
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold text-foreground sm:text-lg">
            {title}
          </h1>
          <Breadcrumbs pathname={pathname} />
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {user ? (
          <span
            className="hidden max-w-[16rem] truncate text-sm text-muted sm:inline"
            title={user.email}
          >
            {user.name} · {user.role}
          </span>
        ) : null}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void logout()}
          aria-label="Sair"
          title="Sair"
        >
          <LogOut className="size-4" />
        </Button>
        {mounted ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={toggleTheme}
            aria-label="Alternar tema"
          >
            {theme === "dark" ? (
              <Sun className="size-4" />
            ) : (
              <Moon className="size-4" />
            )}
          </Button>
        ) : (
          <div className="size-9" />
        )}
      </div>
    </header>
  );
}