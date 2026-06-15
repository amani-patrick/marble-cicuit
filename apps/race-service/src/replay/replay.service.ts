import { Injectable, NotFoundException } from '@nestjs/common';
import type { RaceReplayPackage } from '@marble-circuit/shared-types';
import { getMarble } from '../marbles/marble-catalog';
import { RaceService } from '../race/race.service';
import { TelemetryService } from '../telemetry/telemetry.service';
import { LeagueService } from '../league/league.service';

@Injectable()
export class ReplayService {
  constructor(
    private readonly races: RaceService,
    private readonly telemetry: TelemetryService,
    private readonly league: LeagueService,
  ) {}

  async getReplayPackage(raceId: string): Promise<RaceReplayPackage> {
    const entity = await this.races.getRaceEntity(raceId);
    if (!entity.results?.length) {
      throw new NotFoundException('Race results not available');
    }

    const winner = entity.results[0];
    const winnerMarble = getMarble(winner.marbleId);
    const second = entity.results[1];
    const finishGap = second
      ? Math.max(0, second.finishTimeMs - winner.finishTimeMs)
      : 0;

    const standings = await this.league.getStandings();
    const winnerRank =
      standings.findIndex((s) => s.marbleId === winner.marbleId) + 1;
    const isUpset = winnerRank === 0 || winnerRank > 3;

    const frameCount = Math.max(1, entity.telemetryFrameCount ?? 1);
    const highlightSeconds = 15;
    const tickHz = entity.telemetryTickHz ?? 15;
    const highlightFrames = Math.min(
      frameCount - 1,
      Math.floor(highlightSeconds * tickHz),
    );
    const frameEnd = frameCount - 1;
    const frameStart = Math.max(0, frameEnd - highlightFrames);

    const webBase = process.env.FRONTEND_URL || 'http://localhost:3100';
    const apiBase = process.env.PUBLIC_API_URL || 'http://localhost:4100';

    return {
      raceId: entity.id,
      winnerMarbleId: winner.marbleId,
      winnerName: winnerMarble?.displayName ?? winner.marbleId,
      winnerColorHex: winnerMarble?.colorHex ?? '#f5c542',
      results: entity.results,
      highlight: {
        frameStart,
        frameEnd,
        progressStart: frameStart / Math.max(1, frameCount - 1),
        progressEnd: 1,
        durationMs: Math.round((highlightFrames / tickHz) * 1000),
      },
      finishGap,
      isUpset,
      verifyUrl: `${webBase}/race/${entity.id}/verify`,
      shareUrl: `${webBase}/race/${entity.id}/replay`,
      apiVerifyUrl: `${apiBase}/races/${entity.id}/verify`,
      racingStartedAt: entity.racingStartedAt?.toISOString(),
      racingEndsAt: entity.racingEndsAt?.toISOString(),
      telemetryFrameCount: frameCount,
      telemetryTickHz: tickHz,
    };
  }
}
