import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../auth/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../auth/decorators/permissions.decorator.js';
import { Permission } from '../../auth/permissions.js';
import type { AuthenticatedUser } from '../../auth/types/auth-user.js';
import { CreateMovementDto } from './dto/create-movement.dto.js';
import { ListMovementsQueryDto } from './dto/list-movements-query.dto.js';
import { MovementsService } from './movements.service.js';

@ApiTags('movements')
@Controller('movements')
export class MovementsController {
  constructor(private readonly movementsService: MovementsService) {}

  @Get()
  @RequirePermissions(Permission.MOVEMENTS_READ)
  list(@Query() query: ListMovementsQueryDto) {
    return this.movementsService.list(query);
  }

  @Get(':id')
  @RequirePermissions(Permission.MOVEMENTS_READ)
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.movementsService.getById(id);
  }

  @Post()
  @RequirePermissions(Permission.MOVEMENTS_WRITE)
  create(
    @Body() dto: CreateMovementDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.movementsService.create(dto, user);
  }
}