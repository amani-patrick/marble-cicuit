import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import type { MarbleProfile, MarbleStanding, RaceResult } from '@marble-circuit/shared-types';
import { MARBLE_CATALOG, getMarble } from '../marbles/marble-catalog';
import { MarbleStandingEntity } from './marble-standing.entity';
import { RaceResultEntryEntity } from './race-result-entry.entity';

const FORM_LENGTH = 10;

function pointsForPosition(position: number): number {
  if (position === 1) return 10;
  if (position === 2) return 6;
  if (position === 3) return 4;
  if (position === 4) return 2;
  return 1;
}

@Injectable()
export class LeagueService implements OnModuleInit {
  constructor(
    @InjectRepository(MarbleStandingEntity)
    private readonly standings: Repository<MarbleStandingEntity>,
    @InjectRepository(RaceResultEntryEntity)
    private readonly entries: Repository<RaceResultEntryEntity>,
  ) {}

  async onModuleInit() {
    await this.ensureCatalogRows();
  }

  private async ensureCatalogRows(): Promise<void> {
    for (const marble of MARBLE_CATALOG) {
      const existing = await this.standings.findOne({ where: { marbleId: marble.id } });
      if (!existing) {
        await this.standings.save(
          this.standings.create({
            marbleId: marble.id,
            seasonPoints: 0,
            wins: 0,
            podiums: 0,
            racesRun: 0,
            form: [],
          }),
        );
      }
    }
  }

  toStandingDto(entity: MarbleStandingEntity): MarbleStanding | null {
    const marble = getMarble(entity.marbleId);
    if (!marble) return null;
    return {
      marbleId: entity.marbleId,
      displayName: marble.displayName,
      colorHex: marble.colorHex,
      slug: marble.slug,
      seasonPoints: entity.seasonPoints,
      wins: entity.wins,
      podiums: entity.podiums,
      racesRun: entity.racesRun,
      form: entity.form,
      winRate: entity.racesRun > 0 ? entity.wins / entity.racesRun : 0,
    };
  }

  async getStandings(limit = 8): Promise<MarbleStanding[]> {
    await this.ensureCatalogRows();
    const rows = await this.standings.find({
      order: { seasonPoints: 'DESC', wins: 'DESC', racesRun: 'ASC' },
      take: limit,
    });
    return rows
      .map((row) => this.toStandingDto(row))
      .filter((s): s is MarbleStanding => Boolean(s));
  }

  async getMarbleProfile(idOrSlug: string): Promise<MarbleProfile> {
    const marble =
      getMarble(idOrSlug) ?? MARBLE_CATALOG.find((m) => m.slug === idOrSlug);
    if (!marble) {
      throw new NotFoundException('Marble not found');
    }

    await this.ensureCatalogRows();
    let row = await this.standings.findOne({ where: { marbleId: marble.id } });
    if (!row) {
      row = await this.standings.save(
        this.standings.create({
          marbleId: marble.id,
          seasonPoints: 0,
          wins: 0,
          podiums: 0,
          racesRun: 0,
          form: [],
        }),
      );
    }

    const recent = await this.entries.find({
      where: { marbleId: marble.id },
      order: { completedAt: 'DESC' },
      take: 10,
    });

    const standing = this.toStandingDto(row)!;

    return {
      ...marble,
      standing,
      recentRaces: recent.map((e) => ({
        raceId: e.raceId,
        position: e.position,
        finishTimeMs: e.finishTimeMs,
        completedAt: e.completedAt.toISOString(),
      })),
    };
  }

  async recordRaceResults(
    raceId: string,
    results: RaceResult[],
    pointsMultiplier = 1,
  ): Promise<void> {
    const existing = await this.entries.findOne({ where: { raceId } });
    if (existing) return;

    const completedAt = new Date();

    for (const result of results) {
      await this.entries.save(
        this.entries.create({
          id: `rr_${randomBytes(4).toString('hex')}`,
          raceId,
          marbleId: result.marbleId,
          position: result.position,
          finishTimeMs: result.finishTimeMs,
          completedAt,
        }),
      );

      await this.ensureCatalogRows();
      let row = await this.standings.findOne({ where: { marbleId: result.marbleId } });
      if (!row) {
        row = this.standings.create({
          marbleId: result.marbleId,
          seasonPoints: 0,
          wins: 0,
          podiums: 0,
          racesRun: 0,
          form: [],
        });
      }

      row.seasonPoints += pointsForPosition(result.position) * pointsMultiplier;
      row.racesRun += 1;
      if (result.position === 1) row.wins += 1;
      if (result.position <= 3) row.podiums += 1;
      row.form = [result.position, ...row.form].slice(0, FORM_LENGTH);

      await this.standings.save(row);
    }
  }

  getHotMarble(standings: MarbleStanding[]): MarbleStanding | null {
    if (!standings.length) return null;
    const withForm = standings.filter((s) => s.form.length >= 2);
    if (!withForm.length) return standings[0];
    return [...withForm].sort((a, b) => {
      const aWins = a.form.filter((p) => p === 1).length;
      const bWins = b.form.filter((p) => p === 1).length;
      if (bWins !== aWins) return bWins - aWins;
      return b.seasonPoints - a.seasonPoints;
    })[0];
  }
}
