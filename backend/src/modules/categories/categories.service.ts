import { Injectable, NotFoundException } from '@nestjs/common';
import { BusinessException } from '../../common/exceptions/business.exception.js';
import { CategoriesRepository } from './categories.repository.js';
import type { CreateCategoryDto } from './dto/create-category.dto.js';
import type { UpdateCategoryDto } from './dto/update-category.dto.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly categoriesRepository: CategoriesRepository) {}

  list() {
    return this.categoriesRepository.findMany();
  }

  async getById(id: string) {
    const category = await this.categoriesRepository.findById(id);
    if (!category) {
      throw new NotFoundException('Categoria não encontrada.');
    }
    return category;
  }

  async create(dto: CreateCategoryDto) {
    const exists = await this.categoriesRepository.findByName(dto.name);
    if (exists) {
      throw new BusinessException('Já existe uma categoria com este nome.');
    }
    return this.categoriesRepository.create({
      name: dto.name,
      description: dto.description,
    });
  }

  async update(id: string, dto: UpdateCategoryDto) {
    await this.getById(id);
    if (dto.name) {
      const exists = await this.categoriesRepository.findByName(dto.name);
      if (exists && exists.id !== id) {
        throw new BusinessException('Já existe uma categoria com este nome.');
      }
    }
    return this.categoriesRepository.update(id, dto);
  }

  async remove(id: string) {
    await this.getById(id);
    const linked = await this.categoriesRepository.countProducts(id);
    if (linked > 0) {
      throw new BusinessException(
        'Não é possível excluir categoria vinculada a produtos.',
      );
    }
    return this.categoriesRepository.delete(id);
  }
}