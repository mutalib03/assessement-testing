import { IsInt, IsMongoId, Min } from 'class-validator';

export class CreateWalletDto {
  @IsInt()
  @Min(0)
  balance: number; // kobo
}

export class TransferDto {
  @IsMongoId()
  fromWalletId: string;

  @IsMongoId()
  toWalletId: string;

  @IsInt()
  @Min(100)
  amount: number; // kobo, minimum ₦1
}