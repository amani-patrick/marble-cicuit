export interface TrackConfig {
  id: string;
  displayName: string;
  lengthUnits: number;
  gravity: { x: number; y: number };
  friction: number;
  laneWidth: number;
  spawnSpread: number;
}

export const KIGALI_CIRCUIT: TrackConfig = {
  id: 'kigali_circuit',
  displayName: 'Kigali Circuit',
  lengthUnits: 1200,
  gravity: { x: 0.2, y: 9.81 },
  friction: 0.015,
  laneWidth: 480,
  spawnSpread: 360,
};

export const KIGALI_NEON: TrackConfig = {
  id: 'kigali_neon',
  displayName: 'Kigali Neon Circuit',
  lengthUnits: 1200,
  gravity: { x: 0.2, y: 9.81 },
  friction: 0.015,
  laneWidth: 480,
  spawnSpread: 360,
};

export const VOLCANO_DESCENT: TrackConfig = {
  id: 'volcano_descent',
  displayName: 'Volcano Descent',
  lengthUnits: 1200,
  gravity: { x: 0.2, y: 9.81 },
  friction: 0.015,
  laneWidth: 480,
  spawnSpread: 360,
};

export const RAINFOREST_RUSH: TrackConfig = {
  id: 'rainforest_rush',
  displayName: 'Rainforest Rush',
  lengthUnits: 1200,
  gravity: { x: 0.2, y: 9.81 },
  friction: 0.015,
  laneWidth: 480,
  spawnSpread: 360,
};

export const GLACIER_RUN: TrackConfig = {
  id: 'glacier_run',
  displayName: 'Glacier Run',
  lengthUnits: 1200,
  gravity: { x: 0.2, y: 9.81 },
  friction: 0.015,
  laneWidth: 480,
  spawnSpread: 360,
};

export const SAHARA_SPRINT: TrackConfig = {
  id: 'sahara_sprint',
  displayName: 'Sahara Sprint',
  lengthUnits: 1200,
  gravity: { x: 0.2, y: 9.81 },
  friction: 0.015,
  laneWidth: 480,
  spawnSpread: 360,
};

export const TRACKS: Record<string, TrackConfig> = {
  kigali_circuit: KIGALI_CIRCUIT,
  kigali_neon: KIGALI_NEON,
  volcano_descent: VOLCANO_DESCENT,
  rainforest_rush: RAINFOREST_RUSH,
  glacier_run: GLACIER_RUN,
  sahara_sprint: SAHARA_SPRINT,
};

/** Same physics for world skins — different 3D/broadcast visuals only. */
const PHYSICS_ALIASES: Record<string, string> = {
  kigali_neon: 'kigali_circuit',
  volcano_descent: 'kigali_circuit',
  rainforest_rush: 'kigali_circuit',
  glacier_run: 'kigali_circuit',
  sahara_sprint: 'kigali_circuit',
};

export const WORLD_TRACK_ROTATION = [
  'kigali_circuit',
  'volcano_descent',
  'rainforest_rush',
  'sahara_sprint',
  'glacier_run',
  'kigali_neon',
] as const;

export function getTrack(id: string): TrackConfig {
  const resolvedId = PHYSICS_ALIASES[id] ?? id;
  const base = TRACKS[resolvedId] ?? TRACKS[id];
  if (!base) {
    throw new Error(`Unknown track: ${id}`);
  }
  if (id !== resolvedId && TRACKS[id]) {
    return TRACKS[id];
  }
  return base;
}

export function visualThemeForTrack(trackId: string): 'day' | 'neon' {
  if (trackId === 'kigali_neon') return 'neon';
  if (trackId === 'volcano_descent') return 'neon';
  if (trackId === 'glacier_run') return 'neon';
  return 'day';
}

export {
  getTrackBranching,
  forkY,
  mergeY,
  type TrackBranchingConfig,
  type BranchLaneModifiers,
} from './branches';
