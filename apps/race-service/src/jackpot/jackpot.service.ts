import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { JackpotState } from '@marble-circuit/shared-types';
import { BetType, BetStatus } from '@marble-circuit/shared-types';
import type { BetEntity } from '../betting/bet.entity';
import { JackpotPoolEntity } from './jackpot-pool.entity';
import { MockWalletService } from '../wallet/mock-wallet.service';

@Injectable()
export class JackpotService implements OnModuleInit {
  private readonly contributeRate =
    Number(process.env.JACKPOT_CONTRIBUTE_PERCENT || 5) / 100;
  private readonly triggerEvery = Number(process.env.JACKPOT_TRIGGER_RACES || 8);

  constructor(
    @InjectRepository(JackpotPoolEntity)
    private readonly pool: Repository<JackpotPoolEntity>,
    private readonly wallet: MockWalletService,
  ) {}

  async onModuleInit() {
    await this.ensurePool();
  }

  private async ensurePool(): Promise<JackpotPoolEntity> {
    let row = await this.pool.findOne({ where: { id: 'global' } });
    if (!row) {
      row = await this.pool.save(
        this.pool.create({
          id: 'global',
          poolRwf: Number(process.env.JACKPOT_SEED_RWF || 25000),
          racesSincePayout: 0,
        }),
      );
    }
    return row;
  }

  async getState(): Promise<JackpotState> {
    const row = await this.ensurePool();
    return {
      poolRwf: row.poolRwf,
      racesSincePayout: row.racesSincePayout,
      lastPayoutRwf: row.lastPayoutRwf ?? undefined,
      lastWinnerUserId: row.lastWinnerUserId ?? undefined,
    };
  }

  async contributeFromRace(totalPoolRwf: number): Promise<JackpotState> {
    const row = await this.ensurePool();
    const add = Math.max(0, Math.floor(totalPoolRwf * this.contributeRate));
    row.poolRwf += add;
    row.racesSincePayout += 1;
    await this.pool.save(row);
    return this.getState();
  }

  async tryAwardWinJackpot(bets: BetEntity[]): Promise<JackpotState> {
    const row = await this.ensurePool();
    const winBets = bets.filter(
      (b) => b.type === BetType.WIN && b.status === BetStatus.WON && b.payoutRwf,
    );

    if (!winBets.length || row.poolRwf <= 0) {
      return this.getState();
    }

    const shouldTrigger =
      row.racesSincePayout >= this.triggerEvery || row.poolRwf >= 100_000;
    if (!shouldTrigger) {
      return this.getState();
    }

    const totalWinStake = winBets.reduce((sum, b) => sum + b.amountRwf, 0);
    let awarded = 0;
    let topUser = winBets[0].userId;

    for (const bet of winBets) {
      const share =
        totalWinStake > 0
          ? Math.floor((row.poolRwf * bet.amountRwf) / totalWinStake)
          : Math.floor(row.poolRwf / winBets.length);
      if (share > 0) {
        await this.wallet.credit(bet.userId, share);
        bet.payoutRwf = (bet.payoutRwf ?? 0) + share;
        awarded += share;
        topUser = bet.userId;
      }
    }

    row.lastPayoutRwf = awarded;
    row.lastWinnerUserId = topUser;
    row.poolRwf = Math.max(0, row.poolRwf - awarded);
    row.racesSincePayout = 0;
    await this.pool.save(row);
    return this.getState();
  }
}
