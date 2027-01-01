import { Injectable } from '@nestjs/common';
import { MovementType, ProductStatus } from '@prisma/client';
import { getStockSituation } from '../../domain/inventory.rules.js';
import { PrismaService } from '../../prisma/prisma.service.js';

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(reference = new Date()) {
    const periodStart = startOfMonth(reference);
    const periodEnd = endOfMonth(reference);

    const products = await this.prisma.product.findMany({
      where: { status: ProductStatus.ACTIVE },
      include: { category: true },
    });

    const monthMovements = await this.prisma.stockMovement.findMany({
      where: {
        createdAt: { gte: periodStart, lte: periodEnd },
      },
      orderBy: { createdAt: 'desc' },
      include: { product: { include: { category: true } } },
    });

    const stockValue = Number(
      products
        .reduce((sum, p) => sum + p.quantity * Number(p.unitCost), 0)
        .toFixed(2),
    );

    let lowStockCount = 0;
    let outOfStockCount = 0;
    const criticalAlerts: typeof products = [];

    for (const p of products) {
      const situation = getStockSituation(p.quantity, p.minStock);
      if (situation === 'baixo') lowStockCount += 1;
      if (situation === 'esgotado') outOfStockCount += 1;
      if (situation === 'baixo' || situation === 'esgotado') {
        criticalAlerts.push(p);
      }
    }

    criticalAlerts.sort((a, b) => a.quantity - b.quantity);

    const daysInMonth = endOfMonth(reference).getDate();
    const entriesVsExitsByDay: {
      date: string;
      entrada: number;
      saida: number;
    }[] = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const label = String(day).padStart(2, '0');
      const dayMovements = monthMovements.filter(
        (m) => new Date(m.createdAt).getDate() === day,
      );
      entriesVsExitsByDay.push({
        date: label,
        entrada: dayMovements
          .filter((m) => m.type === MovementType.ENTRADA)
          .reduce((s, m) => s + m.quantity, 0),
        saida: dayMovements
          .filter((m) => m.type === MovementType.SAIDA)
          .reduce((s, m) => s + m.quantity, 0),
      });
    }

    const categoryMap = new Map<string, number>();
    for (const p of products) {
      categoryMap.set(p.category.name, (categoryMap.get(p.category.name) ?? 0) + 1);
    }

    const recentMovements = await this.prisma.stockMovement.findMany({
      orderBy: { createdAt: 'desc' },
      take: 8,
      include: { product: { include: { category: true } } },
    });

    return {
      totalActiveProducts: products.length,
      stockValue,
      lowStockCount,
      outOfStockCount,
      movementsInPeriod: monthMovements.length,
      period: { start: periodStart.toISOString(), end: periodEnd.toISOString() },
      entriesVsExitsByDay,
      productsByCategory: [...categoryMap.entries()].map(([category, count]) => ({
        category,
        count,
      })),
      recentMovements,
      criticalAlerts,
    };
  }
}