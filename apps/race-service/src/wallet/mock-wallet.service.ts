import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import type {
  MoMoDepositResponse,
  MoMoWithdrawResponse,
  WalletBalance,
} from '@marble-circuit/shared-types';
import { MockWalletEntity } from './mock-wallet.entity';

const DEFAULT_BALANCE = 100_000;

@Injectable()
export class MockWalletService {
  constructor(
    @InjectRepository(MockWalletEntity)
    private readonly wallets: Repository<MockWalletEntity>,
  ) {}

  async getBalance(userId: string): Promise<WalletBalance> {
    let wallet = await this.wallets.findOne({ where: { userId } });
    if (!wallet) {
      wallet = await this.wallets.save(
        this.wallets.create({
          userId,
          balanceRwf: DEFAULT_BALANCE,
          heldRwf: 0,
        }),
      );
    }
    return {
      userId,
      balanceRwf: wallet.balanceRwf,
      heldRwf: wallet.heldRwf,
    };
  }

  async hold(userId: string, amount: number): Promise<void> {
    const wallet = await this.wallets.findOne({ where: { userId } });
    if (!wallet || wallet.balanceRwf < amount) {
      throw new Error('Insufficient balance');
    }
    wallet.balanceRwf -= amount;
    wallet.heldRwf += amount;
    await this.wallets.save(wallet);
  }

  async releaseHold(userId: string, amount: number): Promise<void> {
    const wallet = await this.wallets.findOne({ where: { userId } });
    if (!wallet) return;
    wallet.heldRwf = Math.max(0, wallet.heldRwf - amount);
    wallet.balanceRwf += amount;
    await this.wallets.save(wallet);
  }

  async settleHold(userId: string, heldAmount: number, payout: number): Promise<void> {
    const wallet = await this.wallets.findOne({ where: { userId } });
    if (!wallet) return;
    wallet.heldRwf = Math.max(0, wallet.heldRwf - heldAmount);
    wallet.balanceRwf += payout;
    await this.wallets.save(wallet);
  }

  async credit(userId: string, amount: number): Promise<void> {
    if (amount <= 0) return;
    let wallet = await this.wallets.findOne({ where: { userId } });
    if (!wallet) {
      wallet = await this.wallets.save(
        this.wallets.create({
          userId,
          balanceRwf: DEFAULT_BALANCE,
          heldRwf: 0,
        }),
      );
    }
    wallet.balanceRwf += amount;
    await this.wallets.save(wallet);
  }

  async momoDeposit(userId: string, phone: string, amountRwf: number): Promise<MoMoDepositResponse> {
    if (amountRwf < 100 || amountRwf > 500_000) {
      throw new Error('Amount must be between 100 and 500,000 RWF');
    }
    const normalized = phone.replace(/\D/g, '');
    if (normalized.length < 9) {
      throw new Error('Invalid MoMo phone number');
    }
    await this.credit(userId, amountRwf);
    const balance = await this.getBalance(userId);
    return {
      ok: true,
      reference: `MOMO-${randomBytes(3).toString('hex').toUpperCase()}`,
      amountRwf,
      newBalanceRwf: balance.balanceRwf,
      message: `Mock MTN MoMo: ${amountRwf.toLocaleString()} RWF credited from ${normalized.slice(-4).padStart(normalized.length, '*')}`,
    };
  }

  async momoWithdraw(userId: string, phone: string, amountRwf: number): Promise<MoMoWithdrawResponse> {
    if (amountRwf < 100) {
      throw new Error('Minimum withdrawal is 100 RWF');
    }
    const wallet = await this.wallets.findOne({ where: { userId } });
    if (!wallet || wallet.balanceRwf < amountRwf) {
      throw new Error('Insufficient balance');
    }
    const normalized = phone.replace(/\D/g, '');
    if (normalized.length < 9) {
      throw new Error('Invalid MoMo phone number');
    }
    wallet.balanceRwf -= amountRwf;
    await this.wallets.save(wallet);
    return {
      ok: true,
      reference: `MOMO-OUT-${randomBytes(3).toString('hex').toUpperCase()}`,
      amountRwf,
      newBalanceRwf: wallet.balanceRwf,
      message: `Mock MTN MoMo: ${amountRwf.toLocaleString()} RWF sent to ${normalized.slice(-4).padStart(normalized.length, '*')}`,
    };
  }
}
