import { Module } from '@nestjs/common';
import { WalletModule } from './wallet/wallet.module.js';
import { HealthController } from './health/health.controller.js';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config'
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('MONGODB_URI'),
      }),
    }),
    WalletModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}