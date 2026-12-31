import { OmitType, PartialType } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';
import { CreateProductDto } from './create-product.dto.js';

export class UpdateProductDto extends PartialType(
  OmitType(CreateProductDto, [
    'initialQuantity',
    'initialResponsibleName',
    'sku',
  ] as const),
) {
  @IsOptional()
  @IsString()
  @MinLength(2)
  sku?: string;
}