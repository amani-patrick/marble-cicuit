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

export const TRACKS: Record<string, TrackConfig> = {
  kigali_circuit: KIGALI_CIRCUIT,
  kigali_neon: KIGALI_NEON,
};

/** Same physics for neon skin — different broadcast visuals only. */
const PHYSICS_ALIASES: Record<string, string> = {
  kigali_neon: 'kigali_circuit',
};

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
  return trackId === 'kigali_neon' ? 'neon' : 'day';
}
