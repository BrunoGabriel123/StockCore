import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  MinLength,
} from 'class-validator';

export class CreateProductDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsString()
  @MinLength(2)
  sku!: string;

  @IsString()
  @MinLength(1)
  description!: string;

  @IsUUID()
  categoryId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  minStock!: number;

  @Type(() => Number)
  @Min(0)
  unitCost!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  initialQuantity?: number;

  @IsOptional()
  @IsString()
  @MinLength(2)
  initialResponsibleName?: string;
}