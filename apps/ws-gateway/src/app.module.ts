import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MarbleGateway } from './marble.gateway';
import { RedisSubscriber } from './redis.subscriber';
import { HealthController } from './health.controller';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  controllers: [HealthController],
  providers: [MarbleGateway, RedisSubscriber],
})
export class AppModule {}
