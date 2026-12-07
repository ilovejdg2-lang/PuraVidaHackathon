import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import '@humanitarian-platform/shared';
import { AppModule } from './app.module.js';

async function bootstrap() {
  // Carga el env por concern (.env.db/.env.auth/.env.integrations/.env.app)
  // antes de que Nest construya su DI. Ver scripts/load-api-env.mjs.
  // @ts-expect-error module .mjs sin declaration; verificado en runtime
  await import('../scripts/load-api-env.mjs').then(({ loadApiEnv }) =>
    loadApiEnv(),
  );
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' });
  await app.listen(process.env.API_PORT ?? 3001);
}
await bootstrap();
