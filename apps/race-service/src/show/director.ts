import type {
  DirectorShotId,
  ShowDirectorState,
  ShowSegment,
  TelemetryBlob,
  TrackBranchId,
} from '@marble-circuit/shared-types';
import type { Marble } from '@marble-circuit/shared-types';
import { getTrackBranching } from '@marble-circuit/track-data';
import { segmentProgress, type ResolvedSegment } from './segments';

const MIN_SHOT_MS = 2_500;
const HELICAM_INTERVAL_MS = 8_000;

export interface DirectorInput {
  segment: ShowSegment;
  resolved: ResolvedSegment;
  now: Date;
  progress: number;
  frameIndex: number;
  marbles: Marble[];
  marbleIds: string[];
  telemetry: TelemetryBlob | null;
  lastShot: { shotId: DirectorShotId; changedAtMs: number } | null;
  lastLeaderId: string | null;
  preferredShot?: DirectorShotId | null;
  trackId?: string;
}

function shot(
  shotId: DirectorShotId,
  now: Date,
  focusMarbleIds: string[],
  transition: 'cut' | 'ease' = 'ease',
  extras?: Pick<ShowDirectorState, 'secondaryFocusMarbleIds' | 'layout'>,
): ShowDirectorState {
  return {
    shotId,
    shotStartedAt: now.toISOString(),
    focusMarbleIds,
    transition,
    ...extras,
  };
}

function rankingsFromTelemetry(
  telemetry: TelemetryBlob,
  marbleIds: string[],
  frameIndex: number,
): { id: string; progress: number; branch: TrackBranchId }[] {
  return marbleIds
    .map((id) => {
      const frames = telemetry.marbles[id];
      if (!frames?.length) return null;
      const idx = Math.min(frameIndex, frames.length - 1);
      const frame = frames[idx];
      return {
        id,
        progress: Math.min(1, frame.y / telemetry.trackLength),
        branch: frame.branch ?? 'main',
      };
    })
    .filter((r): r is { id: string; progress: number; branch: TrackBranchId } => Boolean(r))
    .sort((a, b) => b.progress - a.progress);
}

type JunctionPhase = 'split' | 'merge' | null;

function junctionPhase(
  telemetry: TelemetryBlob | null,
  progress: number,
  trackId?: string,
): JunctionPhase {
  const junction = telemetry?.junctions?.[0];
  if (junction) {
    if (progress >= junction.forkProgress + 0.01 && progress < junction.mergeProgress - 0.03) {
      return 'split';
    }
    if (progress >= junction.mergeProgress - 0.05 && progress < junction.mergeProgress + 0.08) {
      return 'merge';
    }
    return null;
  }
  if (!trackId) return null;
  const branching = getTrackBranching(trackId);
  const { forkProgress, mergeProgress } = branching.junction;
  if (progress >= forkProgress + 0.01 && progress < mergeProgress - 0.03) return 'split';
  if (progress >= mergeProgress - 0.05 && progress < mergeProgress + 0.08) return 'merge';
  return null;
}

function branchLeaders(
  ranks: { id: string; progress: number; branch: TrackBranchId }[],
): {
  mainLeader: string | null;
  altLeader: string | null;
  activeBranches: Set<TrackBranchId>;
} {
  const activeBranches = new Set<TrackBranchId>();
  const byBranch = new Map<TrackBranchId, string>();
  for (const row of ranks) {
    activeBranches.add(row.branch);
    if (!byBranch.has(row.branch)) {
      byBranch.set(row.branch, row.id);
    }
  }
  const mainLeader = byBranch.get('main') ?? ranks[0]?.id ?? null;
  const shortcut = byBranch.get('shortcut');
  const long = byBranch.get('long');
  const altLeader =
    shortcut && shortcut !== mainLeader
      ? shortcut
      : long && long !== mainLeader
        ? long
        : null;
  return { mainLeader, altLeader, activeBranches };
}

export function buildDirector(input: DirectorInput): {
  director: ShowDirectorState;
  leaderId: string | null;
  battlePair: [string, string] | null;
  leaderName?: string;
  battleNames?: [string, string];
} {
  const {
    segment,
    resolved,
    now,
    progress,
    frameIndex,
    marbles,
    marbleIds,
    telemetry,
    lastShot,
    lastLeaderId,
    preferredShot,
    trackId,
  } = input;

  const nowMs = now.getTime();
  const segProg = segmentProgress(resolved, nowMs);
  const nameById = new Map(marbles.map((m) => [m.id, m.displayName]));

  const canCut =
    !lastShot || nowMs - lastShot.changedAtMs >= MIN_SHOT_MS;

  if (segment === 'VENUE') {
    return {
      director: shot('VENUE_ORBIT', now, []),
      leaderId: null,
      battlePair: null,
    };
  }

  if (segment === 'DESK') {
    return {
      director: shot('DESK_WIDE', now, []),
      leaderId: null,
      battlePair: null,
    };
  }

  if (segment === 'GRID' || segment === 'LOCKED') {
    const idx = Math.floor((nowMs - resolved.startedAt.getTime()) / 3000);
    const marbleId = marbleIds[idx % Math.max(1, marbleIds.length)];
    return {
      director: shot('MARBLE_HERO', now, marbleId ? [marbleId] : []),
      leaderId: null,
      battlePair: null,
    };
  }

  if (segment === 'COUNTDOWN') {
    return {
      director: shot('GRID_HERO', now, marbleIds.slice(0, 3), 'cut'),
      leaderId: null,
      battlePair: null,
    };
  }

  if (segment === 'PODIUM') {
    const winnerId = marbleIds[0];
    if (segProg < 0.35) {
      const focus = input.lastLeaderId ? [input.lastLeaderId] : marbleIds.slice(0, 1);
      return {
        director: shot('PHOTO_FINISH', now, focus, 'cut'),
        leaderId: lastLeaderId,
        battlePair: null,
      };
    }
    if (segProg < 0.7) {
      const focus = lastLeaderId ? [lastLeaderId] : marbleIds.slice(0, 1);
      return {
        director: shot('PODIUM', now, focus),
        leaderId: lastLeaderId,
        battlePair: null,
        leaderName: focus[0] ? nameById.get(focus[0]) : undefined,
      };
    }
    return {
      director: shot('STATS_CARD', now, []),
      leaderId: lastLeaderId,
      battlePair: null,
    };
  }

  if (segment === 'RACING' && telemetry) {
    const ranks = rankingsFromTelemetry(telemetry, marbleIds, frameIndex);
    const leader = ranks[0];
    const second = ranks[1];
    const leaderId = leader?.id ?? null;
    const leaderName = leaderId ? nameById.get(leaderId) : undefined;
    const phase = junctionPhase(telemetry, progress, trackId);
    const { mainLeader, altLeader, activeBranches } = branchLeaders(ranks);

    let battlePair: [string, string] | null = null;
    if (leader && second && leader.progress - second.progress < 0.02) {
      battlePair = [leader.id, second.id];
    }

    if (progress >= 0.995) {
      return {
        director: shot('PHOTO_FINISH', now, leaderId ? [leaderId] : [], 'cut'),
        leaderId,
        battlePair,
        leaderName,
      };
    }

    if (progress >= 0.85) {
      const focus = battlePair ?? (leaderId ? [leaderId] : []);
      return {
        director: shot('FINISH_LOW', now, focus, canCut ? 'cut' : 'ease'),
        leaderId,
        battlePair,
        leaderName,
        battleNames: battlePair
          ? [nameById.get(battlePair[0]) ?? battlePair[0], nameById.get(battlePair[1]) ?? battlePair[1]]
          : undefined,
      };
    }

    if (
      phase === 'merge' &&
      canCut &&
      altLeader &&
      mainLeader
    ) {
      return {
        director: shot(
          'JUNCTION_MERGE',
          now,
          mainLeader ? [mainLeader] : [],
          'cut',
          {
            secondaryFocusMarbleIds: altLeader ? [altLeader] : [],
            layout: 'merge',
          },
        ),
        leaderId,
        battlePair,
        leaderName,
      };
    }

    if (
      phase === 'split' &&
      canCut &&
      activeBranches.size >= 2 &&
      mainLeader &&
      altLeader
    ) {
      return {
        director: shot(
          'SPLIT_CAM',
          now,
          mainLeader ? [mainLeader] : [],
          'cut',
          {
            secondaryFocusMarbleIds: [altLeader],
            layout: 'split',
          },
        ),
        leaderId,
        battlePair,
        leaderName,
      };
    }

    if (battlePair && canCut) {
      return {
        director: shot('BATTLE_CAM', now, battlePair, 'cut'),
        leaderId,
        battlePair,
        leaderName,
        battleNames: [
          nameById.get(battlePair[0]) ?? battlePair[0],
          nameById.get(battlePair[1]) ?? battlePair[1],
        ],
      };
    }

    if (leaderId && leaderId !== lastLeaderId && canCut) {
      return {
        director: shot('CHASE_LEADER', now, [leaderId], 'cut'),
        leaderId,
        battlePair,
        leaderName,
      };
    }

    if (progress < 0.12) {
      return {
        director: shot('HELICAM', now, marbleIds.slice(0, 4), 'cut'),
        leaderId,
        battlePair,
        leaderName,
      };
    }

    const helicamPhase =
      Math.floor((nowMs - resolved.startedAt.getTime()) / HELICAM_INTERVAL_MS) % 2 === 1;
    if (preferredShot && canCut && progress >= 0.12 && progress < 0.85) {
      if (lastShot?.shotId !== preferredShot) {
        const focus =
          preferredShot === 'HELICAM'
            ? marbleIds.slice(0, 4)
            : preferredShot === 'BATTLE_CAM' && battlePair
              ? battlePair
              : leaderId
                ? [leaderId]
                : [];
        return {
          director: shot(preferredShot, now, focus, 'cut'),
          leaderId,
          battlePair,
          leaderName,
          battleNames: battlePair
            ? [nameById.get(battlePair[0]) ?? battlePair[0], nameById.get(battlePair[1]) ?? battlePair[1]]
            : undefined,
        };
      }
    }
    if (helicamPhase && canCut && lastShot?.shotId !== 'HELICAM') {
      return {
        director: shot('HELICAM', now, leaderId ? [leaderId] : []),
        leaderId,
        battlePair,
        leaderName,
      };
    }

    return {
      director: shot('CHASE_LEADER', now, leaderId ? [leaderId] : []),
      leaderId,
      battlePair,
      leaderName,
      battleNames: battlePair
        ? [nameById.get(battlePair[0]) ?? battlePair[0], nameById.get(battlePair[1]) ?? battlePair[1]]
        : undefined,
    };
  }

  if (segment === 'RACING') {
    if (progress >= 0.85) {
      return {
        director: shot('FINISH_LOW', now, []),
        leaderId: null,
        battlePair: null,
      };
    }
    return {
      director: shot('CHASE_LEADER', now, []),
      leaderId: null,
      battlePair: null,
    };
  }

  return {
    director: shot('VENUE_ORBIT', now, []),
    leaderId: null,
    battlePair: null,
  };
}
