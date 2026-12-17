import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { WalletController } from './wallet.controller.js';
import { WalletService } from './wallet.service.js';
import {
  LedgerEntry, LedgerEntrySchema,
  Transaction, TransactionSchema,
  Wallet, WalletSchema,
} from './wallet.schemas.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Wallet.name, schema: WalletSchema },
      { name: Transaction.name, schema: TransactionSchema },
      { name: LedgerEntry.name, schema: LedgerEntrySchema },
    ]),
  ],
  controllers: [WalletController],
  providers: [WalletService],
})
export class WalletModule {}