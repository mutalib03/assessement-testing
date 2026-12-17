import { BadRequestException, Body, Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { WalletService } from './wallet.service.js';
import { CreateWalletDto, TransferDto } from './wallet.dto.js';

@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Post()
  create(@Body() dto: CreateWalletDto) {
    return this.walletService.create(dto.balance);
  }

  @Post('transfer')
  transfer(@Body() dto: TransferDto, @Headers('idempotency-key') key: string) {
    if (!key) throw new BadRequestException('Idempotency-Key header is required');
    return this.walletService.transfer(dto, key);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.walletService.findOne(id);
  }
}