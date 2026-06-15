import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import type { CameraVoteState, DirectorShotId } from '@marble-circuit/shared-types';

const VOTABLE_SHOTS: { shotId: DirectorShotId; label: string }[] = [
  { shotId: 'HELICAM', label: 'Helicam sweep' },
  { shotId: 'BATTLE_CAM', label: 'Battle cam' },
  { shotId: 'CHASE_LEADER', label: 'Chase the leader' },
];

@Injectable()
export class CameraVoteService implements OnModuleDestroy {
  private readonly redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

  private voteKey(raceId: string) {
    return `camera:vote:${raceId}`;
  }

  private userKey(raceId: string, userId: string) {
    return `camera:vote:user:${raceId}:${userId}`;
  }

  async castVote(
    raceId: string,
    userId: string,
    shotId: DirectorShotId,
  ): Promise<CameraVoteState> {
    if (!VOTABLE_SHOTS.some((o) => o.shotId === shotId)) {
      throw new Error('Invalid camera vote');
    }

    const prev = await this.redis.get(this.userKey(raceId, userId));
    if (prev && prev !== shotId) {
      await this.redis.hincrby(this.voteKey(raceId), prev, -1);
    }

    await this.redis.hincrby(this.voteKey(raceId), shotId, prev === shotId ? 0 : 1);
    await this.redis.set(this.userKey(raceId, userId), shotId);
    return this.getState(raceId, userId);
  }

  async getState(raceId: string, userId?: string): Promise<CameraVoteState> {
    const tallies = await this.redis.hgetall(this.voteKey(raceId));
    const userVote = userId
      ? ((await this.redis.get(this.userKey(raceId, userId))) as DirectorShotId | null)
      : null;

    const options = VOTABLE_SHOTS.map((opt) => ({
      ...opt,
      votes: Number(tallies[opt.shotId] ?? 0),
    }));

    const leading = [...options].sort((a, b) => b.votes - a.votes)[0];
    const leadingShot =
      leading && leading.votes > 0 ? leading.shotId : undefined;

    return {
      raceId,
      open: true,
      userVote: userVote ?? undefined,
      options,
      leadingShot,
    };
  }

  async getWinningShot(raceId: string): Promise<DirectorShotId | null> {
    const state = await this.getState(raceId);
    return state.leadingShot ?? null;
  }

  async clearVotes(raceId: string): Promise<void> {
    const keys = await this.redis.keys(`camera:vote:*:${raceId}*`);
    const allKeys = [this.voteKey(raceId), ...keys.filter((k) => k.includes(`:${raceId}:`))];
    if (allKeys.length) {
      await this.redis.del(...allKeys);
    }
    await this.redis.del(this.voteKey(raceId));
  }

  async onModuleDestroy() {
    await this.redis.quit();
  }
}
