import 'reflect-metadata';
import { resolve } from 'path';
import * as dotenv from 'dotenv';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

// Локально переменные лежат в .env в корне репозитория; в Docker они приходят из окружения.
dotenv.config({ path: resolve(process.cwd(), '../.env') });

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  const port = Number(process.env.PORT ?? process.env.API_PORT ?? 3000);
  await app.listen(port);
  console.log(`API запущен на порту ${port}`);
}

bootstrap();
