import { Body, Controller, Get, Headers, Post } from '@nestjs/common';
import { MockWalletService } from './mock-wallet.service';
import type { MoMoDepositRequest, MoMoWithdrawRequest } from '@marble-circuit/shared-types';

@Controller('wallet')
export class WalletController {
  constructor(private readonly wallet: MockWalletService) {}

  @Get('balance')
  balance(@Headers('x-user-id') userId: string | undefined) {
    return this.wallet.getBalance(userId || 'demo_user');
  }

  @Post('momo/deposit')
  momoDeposit(
    @Headers('x-user-id') userId: string | undefined,
    @Body() body: MoMoDepositRequest,
  ) {
    return this.wallet.momoDeposit(userId || 'demo_user', body.phone, body.amountRwf);
  }

  @Post('momo/withdraw')
  momoWithdraw(
    @Headers('x-user-id') userId: string | undefined,
    @Body() body: MoMoWithdrawRequest,
  ) {
    return this.wallet.momoWithdraw(userId || 'demo_user', body.phone, body.amountRwf);
  }
}
