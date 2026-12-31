export interface NavItem {
  href: string;
  label: string;
  title: string;
}

export const MAIN_NAV: NavItem[] = [
  { href: "/", label: "Dashboard", title: "Dashboard" },
  { href: "/produtos", label: "Produtos", title: "Produtos" },
  { href: "/movimentacoes", label: "Movimentações", title: "Movimentações" },
];

export function getPageTitle(pathname: string): string {
  const item = MAIN_NAV.find(
    (n) => n.href === pathname || (n.href !== "/" && pathname.startsWith(n.href)),
  );
  return item?.title ?? "StockCore";
}