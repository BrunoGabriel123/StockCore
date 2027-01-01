import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import type { StockSituation } from '../../../domain/inventory.rules.js';

export class ListProductsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsIn(['normal', 'baixo', 'esgotado'])
  stockSituation?: StockSituation;

  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE', 'ALL'])
  status?: 'ACTIVE' | 'INACTIVE' | 'ALL';

  @IsOptional()
  @IsIn([
    'name',
    'sku',
    'quantity',
    'unitCost',
    'updatedAt',
    'createdAt',
  ])
  override sortBy?: string = 'name';
}