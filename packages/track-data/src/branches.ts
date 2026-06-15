import type { TrackJunction } from '@marble-circuit/shared-types';

export interface BranchLaneModifiers {
  /** Y distance consumed on the branch segment (before merge snap). */
  segmentLength: number;
  laneScale: number;
  frictionMult: number;
  impulseMult: number;
  /** Extra lateral chaos from wall bounces (shortcut risk). */
  chaos: number;
}

export interface TrackBranchingConfig {
  junction: TrackJunction;
  shortcut: BranchLaneModifiers;
  long: BranchLaneModifiers;
}

const DEFAULT_BRANCHING: TrackBranchingConfig = {
  junction: {
    id: 'mirage_split',
    forkProgress: 0.34,
    mergeProgress: 0.58,
  },
  shortcut: {
    segmentLength: 95,
    laneScale: 0.62,
    frictionMult: 0.88,
    impulseMult: 1.12,
    chaos: 0.35,
  },
  long: {
    segmentLength: 215,
    laneScale: 1.15,
    frictionMult: 0.92,
    impulseMult: 0.9,
    chaos: 0.08,
  },
};

/** Per-world fork timing — physics modifiers stay balanced for comebacks. */
const TRACK_BRANCH_OVERRIDES: Partial<
  Record<string, Pick<TrackBranchingConfig, 'junction'>>
> = {
  volcano_descent: {
    junction: { id: 'lava_fork', forkProgress: 0.32, mergeProgress: 0.56 },
  },
  rainforest_rush: {
    junction: { id: 'canopy_split', forkProgress: 0.36, mergeProgress: 0.6 },
  },
  glacier_run: {
    junction: { id: 'ice_switch', forkProgress: 0.38, mergeProgress: 0.62 },
  },
  sahara_sprint: {
    junction: { id: 'mirage_split', forkProgress: 0.33, mergeProgress: 0.57 },
  },
  kigali_neon: {
    junction: { id: 'neon_cut', forkProgress: 0.35, mergeProgress: 0.59 },
  },
};

export function getTrackBranching(trackId: string): TrackBranchingConfig {
  const override = TRACK_BRANCH_OVERRIDES[trackId];
  if (!override) {
    return DEFAULT_BRANCHING;
  }
  return {
    ...DEFAULT_BRANCHING,
    junction: override.junction,
  };
}

export function forkY(config: TrackBranchingConfig, trackLength: number): number {
  return Math.floor(config.junction.forkProgress * trackLength);
}

export function mergeY(config: TrackBranchingConfig, trackLength: number): number {
  return Math.floor(config.junction.mergeProgress * trackLength);
}
