import { IsIn, IsInt, IsOptional, IsString, IsUUID, Min, MinLength } from 'class-validator';
import type { ApiMovementType } from '../../../domain/inventory.rules.js';

export class CreateMovementDto {
  @IsUUID()
  productId!: string;

  @IsIn(['entrada', 'saida'])
  type!: ApiMovementType;

  @IsInt()
  @Min(1)
  quantity!: number;

  @IsString()
  @MinLength(2)
  reason!: string;

  @IsString()
  @MinLength(2)
  responsibleName!: string;

  @IsOptional()
  @IsUUID()
  performedByUserId?: string;
}