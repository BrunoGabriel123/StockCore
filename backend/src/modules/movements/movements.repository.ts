import { Injectable } from '@nestjs/common';
import type { MovementType, Prisma, StockMovement } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class MovementsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.stockMovement.findUnique({
      where: { id },
      include: { product: { include: { category: true } } },
    });
  }

  findMany(where: Prisma.StockMovementWhereInput, skip: number, take: number) {
    return this.prisma.stockMovement.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: { product: { include: { category: true } } },
    });
  }

  count(where: Prisma.StockMovementWhereInput) {
    return this.prisma.stockMovement.count({ where });
  }

  create(data: Prisma.StockMovementCreateInput): Promise<StockMovement> {
    return this.prisma.stockMovement.create({ data });
  }

  countByProduct(productId: string): Promise<number> {
    return this.prisma.stockMovement.count({ where: { productId } });
  }

  toPrismaType(type: 'entrada' | 'saida'): MovementType {
    return type === 'entrada' ? 'ENTRADA' : 'SAIDA';
  }
}