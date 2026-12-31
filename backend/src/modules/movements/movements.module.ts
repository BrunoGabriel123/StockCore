import { Module } from '@nestjs/common';
import { MovementsController } from './movements.controller.js';
import { MovementsRepository } from './movements.repository.js';
import { MovementsService } from './movements.service.js';

@Module({
  controllers: [MovementsController],
  providers: [MovementsService, MovementsRepository],
  exports: [MovementsService, MovementsRepository],
})
export class MovementsModule {}