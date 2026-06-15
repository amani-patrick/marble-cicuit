import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import {
  BetStatus,
  BetType,
  PlaceBetRequest,
  RaceStatus,
  type Bet,
} from '@marble-circuit/shared-types';
import { BetEntity } from './bet.entity';
import { RaceEntity } from '../race/race.entity';
import { MockWalletService } from '../wallet/mock-wallet.service';
import { SettlementService } from './settlement.service';
import { CreatorService } from '../creator/creator.service';
import { JackpotService } from '../jackpot/jackpot.service';
import { OddsService } from './odds.service';

@Injectable()
export class BettingService {
  private readonly minBet = Number(process.env.MIN_BET_RWF || 100);
  private readonly maxBet = Number(process.env.MAX_BET_RWF || 50000);

  constructor(
    @InjectRepository(BetEntity)
    private readonly bets: Repository<BetEntity>,
    @InjectRepository(RaceEntity)
    private readonly races: Repository<RaceEntity>,
    private readonly wallet: MockWalletService,
    private readonly settlement: SettlementService,
    private readonly creators: CreatorService,
    private readonly jackpot: JackpotService,
    private readonly odds: OddsService,
  ) {}

  toDto(entity: BetEntity): Bet {
    return {
      id: entity.id,
      raceId: entity.raceId,
      userId: entity.userId,
      type: entity.type,
      selection: entity.selection,
      amountRwf: entity.amountRwf,
      status: entity.status,
      payoutRwf: entity.payoutRwf ?? undefined,
      idempotencyKey: entity.idempotencyKey,
      creatorRef: entity.creatorRef ?? undefined,
      createdAt: entity.createdAt.toISOString(),
    };
  }

  async placeBet(
    raceId: string,
    userId: string,
    body: PlaceBetRequest,
    creatorRefHeader?: string,
  ): Promise<Bet> {
    const existing = await this.bets.findOne({
      where: { raceId, idempotencyKey: body.idempotencyKey },
    });
    if (existing) {
      return this.toDto(existing);
    }

    const race = await this.races.findOne({ where: { id: raceId } });
    if (!race) {
      throw new NotFoundException('Race not found');
    }
    if (race.status !== RaceStatus.BETTING_OPEN) {
      throw new BadRequestException('Betting is closed');
    }
    if (Date.now() >= race.bettingClosesAt.getTime()) {
      throw new BadRequestException('Betting window has ended');
    }
    if (body.amountRwf < this.minBet || body.amountRwf > this.maxBet) {
      throw new BadRequestException(`Bet must be between ${this.minBet} and ${this.maxBet} RWF`);
    }
    if (![BetType.WIN, BetType.PLACE, BetType.SHOW].includes(body.type)) {
      throw new BadRequestException('Unsupported bet type for MVP');
    }
    if (body.selection.length !== 1) {
      throw new BadRequestException('Select one marble');
    }
    if (!race.marbleIds.includes(body.selection[0])) {
      throw new BadRequestException('Invalid marble selection');
    }

    const creatorRefRaw = body.creatorRef ?? creatorRefHeader;
    const creator = await this.creators.resolveRef(creatorRefRaw);
    const creatorRef = creator?.ref ?? null;

    try {
      await this.wallet.hold(userId, body.amountRwf);
    } catch {
      throw new BadRequestException('Insufficient balance');
    }

    const bet = this.bets.create({
      id: `bet_${randomBytes(6).toString('hex')}`,
      raceId,
      userId,
      type: body.type,
      selection: body.selection,
      amountRwf: body.amountRwf,
      status: BetStatus.HELD,
      idempotencyKey: body.idempotencyKey,
      creatorRef,
    });

    try {
      const saved = await this.bets.save(bet);
      race.totalPoolRwf += body.amountRwf;
      await this.races.save(race);
      if (creatorRef) {
        await this.creators.recordReferral(creatorRef);
      }
      await this.odds.refreshAndPublish(race);
      return this.toDto(saved);
    } catch (err) {
      await this.wallet.releaseHold(userId, body.amountRwf);
      throw new ConflictException('Could not place bet');
    }
  }

  async getUserBets(raceId: string, userId: string): Promise<Bet[]> {
    const rows = await this.bets.find({ where: { raceId, userId } });
    return rows.map((b) => this.toDto(b));
  }

  async settleRace(race: RaceEntity): Promise<void> {
    if (!race.results) return;
    const bets = await this.bets.find({ where: { raceId: race.id } });
    const settled = this.settlement.settleBets(bets, race.results);

    let totalRake = 0;
    const rakeRate = Number(process.env.RACE_RAKE_PERCENT || 5) / 100;
    const creatorRake = new Map<string, number>();

    for (const bet of settled) {
      if (bet.status === BetStatus.WON && bet.payoutRwf) {
        await this.wallet.settleHold(bet.userId, bet.amountRwf, bet.payoutRwf);
      } else if (bet.status === BetStatus.LOST) {
        await this.wallet.settleHold(bet.userId, bet.amountRwf, 0);
        const rake = Math.floor(bet.amountRwf * rakeRate);
        totalRake += rake;
        if (bet.creatorRef && rake > 0) {
          creatorRake.set(
            bet.creatorRef,
            (creatorRake.get(bet.creatorRef) ?? 0) + rake,
          );
        }
      }
      await this.bets.save(bet);
    }

    for (const [ref, rake] of creatorRake) {
      await this.creators.creditRevShare(ref, rake);
    }

    await this.jackpot.contributeFromRace(race.totalPoolRwf);
    await this.jackpot.tryAwardWinJackpot(settled);

    race.rakeRwf = totalRake;
    await this.races.save(race);
  }

  async refundHeldBets(raceId: string): Promise<void> {
    const bets = await this.bets.find({
      where: { raceId, status: BetStatus.HELD },
    });
    for (const bet of bets) {
      await this.wallet.releaseHold(bet.userId, bet.amountRwf);
      bet.status = BetStatus.REFUNDED;
      bet.payoutRwf = bet.amountRwf;
      await this.bets.save(bet);
    }
  }
}
