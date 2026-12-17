import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types, isValidObjectId } from 'mongoose';
import { LedgerEntry, Transaction, Wallet } from './wallet.schemas.js';
import { TransferDto } from './wallet.dto.js';

@Injectable()
export class WalletService {
  constructor(
    @InjectModel(Wallet.name) private walletModel: Model<Wallet>,
    @InjectModel(Transaction.name) private txModel: Model<Transaction>,
    @InjectModel(LedgerEntry.name) private ledgerModel: Model<LedgerEntry>,
    @InjectConnection() private connection: Connection,
  ) {}

  // Testing helper only. A real app would not expose this.
  create(balance: number) {
    return this.walletModel.create({ balance });
  }

  async findOne(id: string) {
    if (!isValidObjectId(id)) throw new BadRequestException('Invalid wallet id');
    const wallet = await this.walletModel.findById(id);
    if (!wallet) throw new NotFoundException('Wallet not found');
    return wallet;
  }

  async transfer(dto: TransferDto, idempotencyKey: string) {
    if (dto.fromWalletId === dto.toWalletId) {
      throw new BadRequestException('Cannot transfer to the same wallet');
    }

    // Fast path: have we already processed this key?
    const existing = await this.txModel.findOne({ idempotencyKey });
    if (existing) return this.replay(existing, dto);

    const session = await this.connection.startSession();
    try {
      let result: Transaction | undefined;

      // Everything inside either fully succeeds or is fully rolled back
      await session.withTransaction(async () => {
        const txId = new Types.ObjectId();

        const [tx] = await this.txModel.create(
          [{
            _id: txId,
            idempotencyKey,
            fromWalletId: dto.fromWalletId,
            toWalletId: dto.toWalletId,
            amount: dto.amount,
            status: 'success',
          }],
          { session },
        );

        // Atomic conditional debit: the balance check and the change are ONE operation
        const from = await this.walletModel.findOneAndUpdate(
          { _id: dto.fromWalletId, balance: { $gte: dto.amount } },
          { $inc: { balance: -dto.amount } },
          { new: true, session },
        );
        if (!from) throw new BadRequestException('Insufficient funds or wallet not found');

        const to = await this.walletModel.findOneAndUpdate(
          { _id: dto.toWalletId },
          { $inc: { balance: dto.amount } },
          { new: true, session },
        );
        if (!to) throw new NotFoundException('Recipient wallet not found');

        await this.ledgerModel.create(
          [
            { walletId: from._id, transactionId: txId, type: 'DEBIT',
              amount: dto.amount, balanceAfter: from.balance },
            { walletId: to._id, transactionId: txId, type: 'CREDIT',
              amount: dto.amount, balanceAfter: to.balance },
          ],
          { session },
        );

        result = tx;
      });

      return result;
    } catch (err: any) {
      // Two identical requests raced; the unique index made one of them fail (code 11000)
      if (err?.code === 11000) {
        const winner = await this.txModel.findOne({ idempotencyKey });
        if (winner) return this.replay(winner, dto);
      }
      throw err;
    } finally {
      await session.endSession();
    }
  }

  // Same key + same data = return the original result. Same key + different data = error.
  private replay(existing: Transaction, dto: TransferDto) {
    const same =
      String(existing.fromWalletId) === dto.fromWalletId &&
      String(existing.toWalletId) === dto.toWalletId &&
      existing.amount === dto.amount;
    if (!same) throw new ConflictException('Idempotency key reused with different data');
    return existing;
  }
}