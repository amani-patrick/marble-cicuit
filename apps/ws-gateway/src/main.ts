import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
  });
  app.enableCors({
    origin: [process.env.FRONTEND_URL || 'http://localhost:3100'],
    credentials: true,
  });
  const port = process.env.PORT || 3103;
  await app.listen(port);
  new Logger('WsGateway').log(`WebSocket gateway running on port ${port}`);
}

bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
