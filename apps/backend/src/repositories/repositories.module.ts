import { Module } from '@nestjs/common';
import { RepositoriesService } from './repositories.service';
import { RepositoriesController } from './repositories.controller';
import { PrismaService } from '../common/prisma.service';

@Module({
  controllers: [RepositoriesController],
  providers: [RepositoriesService, PrismaService],
  exports: [RepositoriesService],
})
export class RepositoriesModule {}
