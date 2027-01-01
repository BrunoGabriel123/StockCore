import { Injectable, NotFoundException } from '@nestjs/common';
import { MovementType, Prisma, ProductStatus } from '@prisma/client';
import {
  paginatedMeta,
  type PaginatedResult,
} from '../../common/dto/pagination-query.dto.js';
import { BusinessException } from '../../common/exceptions/business.exception.js';
import { getStockSituation } from '../../domain/inventory.rules.js';
import { CategoriesRepository } from '../categories/categories.repository.js';
import { MovementsRepository } from '../movements/movements.repository.js';
import { MovementsService } from '../movements/movements.service.js';
import type { AuthenticatedUser } from '../../auth/types/auth-user.js';
import type { CreateProductDto } from './dto/create-product.dto.js';
import type { ListProductsQueryDto } from './dto/list-products-query.dto.js';
import type { UpdateProductDto } from './dto/update-product.dto.js';
import { ProductsRepository } from './products.repository.js';

@Injectable()
export class ProductsService {
  constructor(
    private readonly productsRepository: ProductsRepository,
    private readonly categoriesRepository: CategoriesRepository,
    private readonly movementsService: MovementsService,
    private readonly movementsRepository: MovementsRepository,
  ) {}

  async getById(id: string) {
    const product = await this.productsRepository.findById(id);
    if (!product) {
      throw new NotFoundException('Produto não encontrado.');
    }
    return product;
  }

  async list(query: ListProductsQueryDto): Promise<PaginatedResult<unknown>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const sortBy = query.sortBy ?? 'name';
    const sortOrder = query.sortOrder ?? 'asc';

    const where: Prisma.ProductWhereInput = {};
    if (query.status === 'ACTIVE' || query.status === 'INACTIVE') {
      where.status = query.status;
    } else if (query.status !== 'ALL') {
      where.status = ProductStatus.ACTIVE;
    }

    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.search?.trim()) {
      const q = query.search.trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { sku: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (query.stockSituation === 'esgotado') {
      where.quantity = { lte: 0 };
    }

    if (query.stockSituation === 'baixo' || query.stockSituation === 'normal') {
      const candidates = await this.productsRepository.findMany({
        where,
        skip: 0,
        take: 10_000,
        orderBy: { [sortBy]: sortOrder },
      });
      const filtered = candidates.filter(
        (p) => getStockSituation(p.quantity, p.minStock) === query.stockSituation,
      );
      const total = filtered.length;
      const data = filtered.slice((page - 1) * limit, page * limit);
      return { data, meta: paginatedMeta(total, page, limit) };
    }

    const total = await this.productsRepository.count(where);
    const data = await this.productsRepository.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
    });
    return { data, meta: paginatedMeta(total, page, limit) };
  }

  async create(dto: CreateProductDto, user: AuthenticatedUser) {
    if (dto.unitCost < 0 || dto.minStock < 0) {
      throw new BusinessException('Valores monetários e estoque mínimo não podem ser negativos.');
    }
    const category = await this.categoriesRepository.findById(dto.categoryId);
    if (!category) {
      throw new BusinessException('Categoria não encontrada.');
    }
    const skuExists = await this.productsRepository.findBySku(dto.sku);
    if (skuExists) {
      throw new BusinessException('Já existe um produto com este SKU.');
    }

    const product = await this.productsRepository.create({
      name: dto.name,
      sku: dto.sku,
      description: dto.description,
      category: { connect: { id: dto.categoryId } },
      quantity: 0,
      minStock: dto.minStock,
      unitCost: dto.unitCost,
      status: ProductStatus.ACTIVE,
    });

    if (dto.initialQuantity && dto.initialQuantity > 0) {
      try {
        await this.movementsService.applyMovement({
          productId: product.id,
          type: MovementType.ENTRADA,
          quantity: dto.initialQuantity,
          reason: 'Estoque inicial',
          responsibleName: user.name,
          performedByUserId: user.id,
        });
      } catch (error) {
        await this.productsRepository.delete(product.id);
        throw error;
      }
    }

    return this.getById(product.id);
  }

  async update(id: string, dto: UpdateProductDto) {
    const current = await this.getById(id);
    if (dto.unitCost !== undefined && dto.unitCost < 0) {
      throw new BusinessException('Custo unitário não pode ser negativo.');
    }
    if (dto.minStock !== undefined && dto.minStock < 0) {
      throw new BusinessException('Estoque mínimo não pode ser negativo.');
    }
    if (dto.categoryId) {
      const category = await this.categoriesRepository.findById(dto.categoryId);
      if (!category) {
        throw new BusinessException('Categoria não encontrada.');
      }
    }
    if (dto.sku && dto.sku.toLowerCase() !== current.sku.toLowerCase()) {
      const skuExists = await this.productsRepository.findBySku(dto.sku);
      if (skuExists) {
        throw new BusinessException('Já existe um produto com este SKU.');
      }
    }

    return this.productsRepository.update(id, {
      name: dto.name,
      sku: dto.sku,
      description: dto.description,
      minStock: dto.minStock,
      unitCost: dto.unitCost,
      ...(dto.categoryId ? { category: { connect: { id: dto.categoryId } } } : {}),
    });
  }

  async remove(id: string) {
    await this.getById(id);
    const movementCount = await this.movementsRepository.countByProduct(id);
    if (movementCount > 0) {
      return this.productsRepository.update(id, {
        status: ProductStatus.INACTIVE,
      });
    }
    return this.productsRepository.delete(id);
  }
}