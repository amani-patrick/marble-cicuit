import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { visualThemeForTrack } from '@marble-circuit/track-data';
import type {
  DirectorShotId,
  RaceSyncState,
  ShowSyncState,
  TelemetryBlob,
} from '@marble-circuit/shared-types';
import { RaceStatus } from '@marble-circuit/shared-types';
import { RaceEntity } from '../race/race.entity';
import { buildSyncState, startsInMs } from '../race/race-sync.util';
import { TelemetryService } from '../telemetry/telemetry.service';
import { getMarblesForRace } from '../marbles/marble-catalog';
import { LeagueService } from '../league/league.service';
import { JackpotService } from '../jackpot/jackpot.service';
import { CameraVoteService } from '../engagement/camera-vote.service';
import { ChatService } from '../chat/chat.service';
import { resolveBrand } from '../brand/brands';
import { themeNightById } from '../theme/nights';
import { buildCommentator } from './commentator';
import { enhanceTier3 } from './commentator-tier3';
import { enhanceGenZ } from './commentator-genz';
import { buildDirector, type DirectorInput } from './director';
import { resolveSegment } from './segments';
import { pickSponsor, sponsorTickerLine } from './sponsors';

interface ShotMemory {
  shotId: DirectorShotId;
  changedAtMs: number;
}

@Injectable()
export class ShowService {
  private readonly telemetryCache = new Map<string, TelemetryBlob>();
  private readonly lastShot = new Map<string, ShotMemory>();
  private readonly lastLeader = new Map<string, string>();

  constructor(
    @InjectRepository(RaceEntity)
    private readonly races: Repository<RaceEntity>,
    private readonly telemetry: TelemetryService,
    private readonly league: LeagueService,
    private readonly jackpot: JackpotService,
    private readonly cameraVote: CameraVoteService,
    private readonly chat: ChatService,
  ) {}

  clearRace(raceId: string): void {
    this.telemetryCache.delete(raceId);
    this.lastShot.delete(raceId);
    this.lastLeader.delete(raceId);
  }

  async buildShowStateFromSync(
    entity: RaceEntity,
    raceSync: RaceSyncState,
    now = new Date(),
    brandSlug?: string,
  ): Promise<ShowSyncState> {
    const resolved = resolveSegment(entity, now);
    const marbles = getMarblesForRace(entity.marbleIds);
    const trackName = entity.trackId.replace(/_/g, ' ');
    const msUntilStart = startsInMs(entity.scheduledAt, now.getTime());
    const raceOrdinal = await this.races.count({ where: { status: RaceStatus.COMPLETE } });

    let telemetry: TelemetryBlob | null = null;
    if (
      entity.telemetryUrl &&
      (entity.status === RaceStatus.RACING ||
        entity.status === RaceStatus.COMPLETE ||
        entity.status === RaceStatus.SETTLING)
    ) {
      telemetry = await this.loadTelemetry(entity.id, entity.telemetryUrl);
    }

    const gridMarbleIndex = Math.floor(
      (now.getTime() - resolved.startedAt.getTime()) / 3000,
    );

    const prevShot = this.lastShot.get(entity.id) ?? null;
    const prevLeader = this.lastLeader.get(entity.id) ?? null;
    const podiumWinnerId = entity.results?.[0]?.marbleId ?? prevLeader;

    const directorInput: DirectorInput = {
      segment: resolved.segment,
      resolved,
      now,
      progress: raceSync.progress,
      frameIndex: raceSync.frameIndex,
      marbles,
      marbleIds: entity.marbleIds,
      telemetry,
      lastShot: prevShot,
      lastLeaderId:
        resolved.segment === 'PODIUM' ? podiumWinnerId ?? prevLeader : prevLeader,
      preferredShot: entity.preferredCameraShot as DirectorShotId | null,
      trackId: entity.trackId,
    };

    const directorOut = buildDirector(directorInput);

    if (!prevShot || directorOut.director.shotId !== prevShot.shotId) {
      this.lastShot.set(entity.id, {
        shotId: directorOut.director.shotId,
        changedAtMs: now.getTime(),
      });
    }

    if (directorOut.leaderId) {
      this.lastLeader.set(entity.id, directorOut.leaderId);
    } else if (podiumWinnerId) {
      this.lastLeader.set(entity.id, podiumWinnerId);
    }

    const winnerMarble = entity.results?.[0]
      ? marbles.find((m) => m.id === entity.results![0].marbleId)
      : undefined;

    const topStandings = await this.league.getStandings(8);
    const hotMarble = this.league.getHotMarble(topStandings);
    const deskLineIndex = Math.floor(
      (now.getTime() - resolved.startedAt.getTime()) / 8000,
    );

    const commentatorInput = {
      segment: resolved.segment,
      raceId: entity.id,
      trackName,
      poolRwf: entity.totalPoolRwf,
      startsInMs: msUntilStart,
      marbles,
      gridMarbleIndex,
      progress: raceSync.progress,
      leaderName: directorOut.leaderName,
      battleNames: directorOut.battleNames,
      winnerName: winnerMarble?.displayName,
      results: entity.results ?? undefined,
      now,
      topStandings,
      hotMarble,
      deskLineIndex,
      tier: 2 as const,
    };

    const baseCommentator = buildCommentator(commentatorInput);
    const tier3 = enhanceTier3(baseCommentator, commentatorInput, raceOrdinal);

    const themeNight = themeNightById(
      (entity.themeNight as import('@marble-circuit/shared-types').ThemeNightId) ?? 'standard',
    );
    const jackpot = await this.jackpot.getState();

    const commentator = enhanceGenZ(tier3, {
      ...commentatorInput,
      trackId: entity.trackId,
      themeNight,
      jackpot,
      raceOrdinal,
    });

    const sponsor = pickSponsor(resolved.segment, raceOrdinal);
    const jackpotLine =
      jackpot.poolRwf > 0
        ? ` · Sprint Jackpot ${jackpot.poolRwf.toLocaleString()} RWF`
        : '';
    const themeLine =
      themeNight.id !== 'standard' ? ` · ${themeNight.label}` : '';
    const cameraVoteState = await this.cameraVote.getState(entity.id);
    const voteOpen =
      entity.status === RaceStatus.BETTING_OPEN ||
      entity.status === RaceStatus.BETTING_CLOSED ||
      entity.status === RaceStatus.SIMULATING;

    return {
      raceId: entity.id,
      serverNow: now.toISOString(),
      segment: resolved.segment,
      segmentStartedAt: resolved.startedAt.toISOString(),
      segmentEndsAt: resolved.endsAt.toISOString(),
      visualTheme: visualThemeForTrack(entity.trackId),
      themeNight,
      brand: resolveBrand(brandSlug),
      chatEnabled: this.chat.isChatEnabled(entity.status),
      cameraVote: { ...cameraVoteState, open: voteOpen },
      director: directorOut.director,
      commentator: {
        tier: commentator.tier,
        caption: commentator.caption,
        ticker: `${commentator.ticker}${sponsorTickerLine(sponsor)}${jackpotLine}${themeLine}`,
        audioCue: commentator.audioCue,
        secondaryAudioCue: commentator.secondaryAudioCue,
        speaker: commentator.speaker,
        deskLines: commentator.deskLines,
      },
      league: {
        topStandings,
        hotMarbleId: hotMarble?.marbleId,
      },
      sponsor,
      jackpot,
    };
  }

  async getShowState(raceId: string, brandSlug?: string): Promise<ShowSyncState> {
    const entity = await this.races.findOne({ where: { id: raceId } });
    if (!entity) {
      throw new NotFoundException('Race not found');
    }
    return this.buildShowState(entity, new Date(), brandSlug);
  }

  async buildShowState(
    entity: RaceEntity,
    now = new Date(),
    brandSlug?: string,
  ): Promise<ShowSyncState> {
    const raceSync = buildSyncState(entity, now);
    return this.buildShowStateFromSync(entity, raceSync, now, brandSlug);
  }

  private async loadTelemetry(
    raceId: string,
    key: string,
  ): Promise<TelemetryBlob | null> {
    const cached = this.telemetryCache.get(raceId);
    if (cached) return cached;
    try {
      const blob = await this.telemetry.load(key);
      this.telemetryCache.set(raceId, blob);
      return blob;
    } catch {
      return null;
    }
  }

  getCachedTelemetry(raceId: string): TelemetryBlob | null {
    return this.telemetryCache.get(raceId) ?? null;
  }
}
