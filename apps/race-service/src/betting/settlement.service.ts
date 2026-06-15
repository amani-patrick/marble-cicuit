import { Injectable } from '@nestjs/common';
import { BetStatus, BetType, type RaceResult } from '@marble-circuit/shared-types';
import type { BetEntity } from '../betting/bet.entity';

@Injectable()
export class SettlementService {
  private readonly rakePercent = Number(process.env.RACE_RAKE_PERCENT || 5) / 100;

  settleBets(bets: BetEntity[], results: RaceResult[]): BetEntity[] {
    const winnersByPosition = new Map(results.map((r) => [r.position, r.marbleId]));
    const first = winnersByPosition.get(1)!;
    const second = winnersByPosition.get(2)!;
    const third = winnersByPosition.get(3)!;

    const pools = new Map<BetType, BetEntity[]>();
    for (const bet of bets) {
      if (bet.status !== BetStatus.HELD) continue;
      const list = pools.get(bet.type) ?? [];
      list.push(bet);
      pools.set(bet.type, list);
    }

    for (const [type, poolBets] of pools) {
      const poolTotal = poolBets.reduce((sum, b) => sum + b.amountRwf, 0);
      const rake = Math.floor(poolTotal * this.rakePercent);
      const netPool = poolTotal - rake;
      const winningBets = poolBets.filter((bet) =>
        this.isWinningBet(bet, type, first, second, third),
      );
      const winningTotal = winningBets.reduce((sum, b) => sum + b.amountRwf, 0);

      for (const bet of poolBets) {
        if (winningBets.includes(bet) && winningTotal > 0) {
          bet.status = BetStatus.WON;
          bet.payoutRwf = Math.floor(netPool * (bet.amountRwf / winningTotal));
        } else {
          bet.status = BetStatus.LOST;
          bet.payoutRwf = 0;
        }
      }
    }

    return bets;
  }

  private isWinningBet(
    bet: BetEntity,
    type: BetType,
    first: string,
    second: string,
    third: string,
  ): boolean {
    const pick = bet.selection[0];
    switch (type) {
      case BetType.WIN:
        return pick === first;
      case BetType.PLACE:
        return pick === first || pick === second;
      case BetType.SHOW:
        return pick === first || pick === second || pick === third;
      default:
        return false;
    }
  }
}
