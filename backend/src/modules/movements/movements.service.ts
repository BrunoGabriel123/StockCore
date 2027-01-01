import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { MovementType, Prisma, ProductStatus } from '@prisma/client';
import {
  paginatedMeta,
  type PaginatedResult,
} from '../../common/dto/pagination-query.dto.js';
import { BusinessException } from '../../common/exceptions/business.exception.js';
import {
  assertPositiveQuantity,
  assertSufficientStock,
} from '../../domain/inventory.rules.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AuthenticatedUser } from '../../auth/types/auth-user.js';
import type { CreateMovementDto } from './dto/create-movement.dto.js';
import type { ListMovementsQueryDto } from './dto/list-movements-query.dto.js';
import { MovementsRepository } from './movements.repository.js';

@Injectable()
export class MovementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly movementsRepository: MovementsRepository,
  ) {}

  async getById(id: string) {
    const movement = await this.movementsRepository.findById(id);
    if (!movement) {
      throw new NotFoundException('Movimentação não encontrada.');
    }
    return movement;
  }

  async list(
    query: ListMovementsQueryDto,
  ): Promise<PaginatedResult<unknown>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const where: Prisma.StockMovementWhereInput = {};

    if (query.productId) where.productId = query.productId;
    if (query.type) {
      where.type = this.movementsRepository.toPrismaType(query.type);
    }
    if (query.from || query.to) {
      where.createdAt = {};
      if (query.from) where.createdAt.gte = new Date(query.from);
      if (query.to) where.createdAt.lte = new Date(query.to);
    }

    const [total, data] = await Promise.all([
      this.movementsRepository.count(where),
      this.movementsRepository.findMany(where, (page - 1) * limit, limit),
    ]);

    return {
      data,
      meta: paginatedMeta(total, page, limit),
    };
  }

  async create(dto: CreateMovementDto, user: AuthenticatedUser) {
    const type = this.movementsRepository.toPrismaType(dto.type);
    return this.applyMovement({
      productId: dto.productId,
      type,
      quantity: dto.quantity,
      reason: dto.reason,
      responsibleName: user.name,
      performedByUserId: user.id,
    });
  }

  async applyMovement(params: {
    productId: string;
    type: MovementType;
    quantity: number;
    reason: string;
    responsibleName: string;
    performedByUserId?: string;
  }) {
    try {
      assertPositiveQuantity(params.quantity);
    } catch (error) {
      throw new BusinessException((error as Error).message);
    }

    const maxAttempts = 4;
    let lastConflict: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await this.prisma.$transaction(
          async (tx) => {
            const product = await tx.product.findUnique({
              where: { id: params.productId },
            });
            if (!product) {
              throw new NotFoundException('Produto não encontrado.');
            }
            if (product.status !== ProductStatus.ACTIVE) {
              throw new BusinessException(
                'Movimentação não permitida para produto inativo.',
              );
            }

            const balanceBefore = product.quantity;
            let balanceAfter = balanceBefore;

            if (params.type === MovementType.ENTRADA) {
              balanceAfter = balanceBefore + params.quantity;
            } else {
              try {
                assertSufficientStock(balanceBefore, params.quantity);
              } catch (error) {
                throw new BusinessException((error as Error).message);
              }
              balanceAfter = balanceBefore - params.quantity;
            }

            const updateResult = await tx.product.updateMany({
              where: {
                id: product.id,
                stockVersion: product.stockVersion,
                status: ProductStatus.ACTIVE,
                ...(params.type === MovementType.SAIDA
                  ? { quantity: { gte: params.quantity } }
                  : {}),
              },
              data: {
                quantity: balanceAfter,
                stockVersion: { increment: 1 },
              },
            });

            if (updateResult.count !== 1) {
              throw new BusinessException(
                'Conflito de concorrência ou estoque insuficiente. Tente novamente.',
                HttpStatus.CONFLICT,
              );
            }

            const movement = await tx.stockMovement.create({
              data: {
                productId: product.id,
                type: params.type,
                quantity: params.quantity,
                balanceBefore,
                balanceAfter,
                reason: params.reason,
                responsibleName: params.responsibleName,
                performedByUserId: params.performedByUserId ?? null,
              },
              include: { product: { include: { category: true } } },
            });

            return movement;
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );
      } catch (error) {
        if (!this.isSerializationConflict(error) || attempt === maxAttempts) {
          if (this.isSerializationConflict(error)) {
            throw new BusinessException(
              'Conflito de concorrência ou estoque insuficiente. Tente novamente.',
              HttpStatus.CONFLICT,
            );
          }
          throw error;
        }
        lastConflict = error;
      }
    }

    throw lastConflict;
  }

  private isSerializationConflict(error: unknown): boolean {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      return error.code === 'P2034';
    }
    return (
      error instanceof Error &&
      error.message.includes('write conflict or a deadlock')
    );
  }
}