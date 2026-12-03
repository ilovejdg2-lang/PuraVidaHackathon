import { NestFactory } from '@nestjs/core';
import '@humanitarian-platform/shared';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
