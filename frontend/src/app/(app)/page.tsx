"use client";

import {
  AlertTriangle,
  ArrowLeftRight,
  DollarSign,
  Package,
} from "lucide-react";
import { AlertsList } from "@/components/inventory/alerts-list";
import { DashboardCharts } from "@/components/inventory/dashboard-charts";
import { RecentMovementsTable } from "@/components/inventory/recent-movements-table";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardMetrics, useInventory, useInventoryHydrated } from "@/hooks/use-inventory";
import { formatCurrency } from "@/lib/format";

function KpiCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 p-5">
        <div>
          <p className="text-sm text-muted">{label}</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
        </div>
        <div className="rounded-lg bg-accent-muted p-2 text-accent">{icon}</div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const hydrated = useInventoryHydrated();
  const metrics = useDashboardMetrics();
  const { products } = useInventory();

  if (!hydrated || !metrics) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Produtos cadastrados"
          value={String(metrics.totalProducts)}
          icon={<Package className="size-5" />}
        />
        <KpiCard
          label="Valor do estoque"
          value={formatCurrency(metrics.stockValue)}
          icon={<DollarSign className="size-5" />}
        />
        <KpiCard
          label="Estoque baixo / esgotado"
          value={`${metrics.lowStockCount} / ${metrics.outOfStockCount}`}
          icon={<AlertTriangle className="size-5" />}
        />
        <KpiCard
          label="Movimentações no mês"
          value={String(metrics.movementsThisMonth)}
          icon={<ArrowLeftRight className="size-5" />}
        />
      </div>

      <DashboardCharts
        entriesVsExitsByDay={metrics.entriesVsExitsByDay}
        productsByCategory={metrics.productsByCategory}
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <RecentMovementsTable
          movements={metrics.recentMovements}
          products={products}
        />
        <AlertsList alerts={metrics.criticalAlerts} />
      </div>
    </div>
  );
}