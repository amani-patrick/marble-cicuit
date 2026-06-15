import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { CreatorProfile } from '@marble-circuit/shared-types';
import { CreatorEntity } from './creator.entity';

const DEFAULT_CREATORS: Omit<CreatorEntity, 'totalEarnedRwf' | 'referredBets'>[] = [
  { ref: 'mc_live', displayName: 'Marble Circuit Live', revShareBps: 800 },
  { ref: 'stream_demo', displayName: 'Demo Streamer', revShareBps: 1200 },
  { ref: 'kigali_tv', displayName: 'Kigali TV', revShareBps: 1000 },
];

@Injectable()
export class CreatorService implements OnModuleInit {
  constructor(
    @InjectRepository(CreatorEntity)
    private readonly creators: Repository<CreatorEntity>,
  ) {}

  async onModuleInit() {
    for (const seed of DEFAULT_CREATORS) {
      const existing = await this.creators.findOne({ where: { ref: seed.ref } });
      if (!existing) {
        await this.creators.save(
          this.creators.create({
            ...seed,
            totalEarnedRwf: 0,
            referredBets: 0,
          }),
        );
      }
    }
  }

  async resolveRef(ref?: string | null): Promise<CreatorEntity | null> {
    if (!ref?.trim()) return null;
    const normalized = ref.trim().toLowerCase();
    return this.creators.findOne({ where: { ref: normalized } });
  }

  async getProfile(ref: string): Promise<CreatorProfile> {
    const creator = await this.resolveRef(ref);
    if (!creator) {
      throw new NotFoundException('Creator not found');
    }
    return {
      ref: creator.ref,
      displayName: creator.displayName,
      revSharePercent: creator.revShareBps / 100,
      totalEarnedRwf: creator.totalEarnedRwf,
      referredBets: creator.referredBets,
    };
  }

  async recordReferral(ref: string): Promise<void> {
    const creator = await this.resolveRef(ref);
    if (!creator) return;
    creator.referredBets += 1;
    await this.creators.save(creator);
  }

  async creditRevShare(ref: string, rakeRwf: number): Promise<number> {
    const creator = await this.resolveRef(ref);
    if (!creator || rakeRwf <= 0) return 0;
    const share = Math.floor((rakeRwf * creator.revShareBps) / 10_000);
    if (share <= 0) return 0;
    creator.totalEarnedRwf += share;
    await this.creators.save(creator);
    return share;
  }
}
