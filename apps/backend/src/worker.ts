import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrapWorker() {
  const logger = new Logger('WorkerMain');
  const app = await NestFactory.createApplicationContext(AppModule);
  logger.log('⚡ Standalone BullMQ Worker process running in background...');
}

bootstrapWorker();
