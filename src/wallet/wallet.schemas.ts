import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ timestamps: true })
export class Wallet {
  // Money is stored as an INTEGER in kobo. 500000 = ₦5,000.
  @Prop({ required: true, default: 0, min: 0 })
  balance: number;

  @Prop({ default: 'NGN' })
  currency: string;
}
export const WalletSchema = SchemaFactory.createForClass(Wallet);

@Schema({ timestamps: true })
export class Transaction {
  // unique: a second request with the same key can't create a second transaction
  @Prop({ required: true, unique: true })
  idempotencyKey: string;

  @Prop({ type: Types.ObjectId, ref: 'Wallet', required: true })
  fromWalletId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Wallet', required: true })
  toWalletId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  amount: number;

  @Prop({ enum: ['processing', 'success', 'failed', 'reversed'], default: 'processing' })
  status: string;
}
export const TransactionSchema = SchemaFactory.createForClass(Transaction);

@Schema({ timestamps: true })
export class LedgerEntry {
  @Prop({ type: Types.ObjectId, ref: 'Wallet', required: true, index: true })
  walletId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Transaction', required: true })
  transactionId: Types.ObjectId;

  @Prop({ required: true, enum: ['DEBIT', 'CREDIT'] })
  type: string;

  @Prop({ required: true, min: 1 })
  amount: number;

  // balance of the wallet right after this entry, for audits
  @Prop({ required: true })
  balanceAfter: number;
}
export const LedgerEntrySchema = SchemaFactory.createForClass(LedgerEntry);