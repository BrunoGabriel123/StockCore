"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { MAIN_NAV } from "@/lib/navigation";

export function Breadcrumbs({ pathname }: { pathname: string }) {
  const current = MAIN_NAV.find((n) =>
    n.href === "/" ? pathname === "/" : pathname.startsWith(n.href),
  );
  const items = [
    { label: "StockCore", href: "/" },
    ...(current && current.href !== "/"
      ? [{ label: current.label, href: current.href }]
      : current
        ? [{ label: "Dashboard", href: "/" }]
        : []),
  ];

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-muted">
      {items.map((item, i) => (
        <span key={`${item.href}-${item.label}`} className="flex items-center gap-1">
          {i > 0 ? <ChevronRight className="size-3.5" /> : null}
          {i === items.length - 1 ? (
            <span className="text-foreground">{item.label}</span>
          ) : (
            <Link href={item.href} className="hover:text-accent">
              {item.label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}