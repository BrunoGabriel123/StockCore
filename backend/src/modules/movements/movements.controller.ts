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
import { CreateMovementDto } from './dto/create-movement.dto.js';
import { ListMovementsQueryDto } from './dto/list-movements-query.dto.js';
import { MovementsService } from './movements.service.js';

@ApiTags('movements')
@Controller('movements')
export class MovementsController {
  constructor(private readonly movementsService: MovementsService) {}

  @Get()
  list(@Query() query: ListMovementsQueryDto) {
    return this.movementsService.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.movementsService.getById(id);
  }

  @Post()
  create(@Body() dto: CreateMovementDto) {
    return this.movementsService.create(dto);
  }
}