export type WorldTrackId =
  | 'kigali_circuit'
  | 'kigali_neon'
  | 'volcano_descent'
  | 'rainforest_rush'
  | 'glacier_run'
  | 'sahara_sprint';

export interface WorldMeta {
  id: WorldTrackId;
  name: string;
  tag: string;
  tagColor: 'primary' | 'secondary' | 'tertiary';
  physicsHook: string;
  recordTime: string;
  stars: number;
  backdrop: string;
  accent: string;
  rail: string;
  fog: string;
}

export const WORLD_CATALOG: Record<WorldTrackId, WorldMeta> = {
  kigali_circuit: {
    id: 'kigali_circuit',
    name: 'Kigali Circuit',
    tag: 'STANDARD',
    tagColor: 'primary',
    physicsHook: 'Balanced Grip',
    recordTime: '00:42.15',
    stars: 3,
    backdrop: '/worlds/kigali_neon.jpg',
    accent: '#d2bbff',
    rail: '#4cd7f6',
    fog: '#15121b',
  },
  kigali_neon: {
    id: 'kigali_neon',
    name: 'Kigali Neon',
    tag: 'CURRENT SELECTION',
    tagColor: 'primary',
    physicsHook: 'Cyber Friction',
    recordTime: '00:42.15',
    stars: 3,
    backdrop: '/worlds/kigali_neon.jpg',
    accent: '#d2bbff',
    rail: '#00f5ff',
    fog: '#020208',
  },
  volcano_descent: {
    id: 'volcano_descent',
    name: 'Volcano Descent',
    tag: 'HIGH RISK',
    tagColor: 'secondary',
    physicsHook: 'Heat Zones',
    recordTime: '01:05.32',
    stars: 5,
    backdrop: '/worlds/volcano_descent.jpg',
    accent: '#ff6b35',
    rail: '#ff2200',
    fog: '#0a0302',
  },
  rainforest_rush: {
    id: 'rainforest_rush',
    name: 'Rainforest Rush',
    tag: 'TECHNICAL',
    tagColor: 'tertiary',
    physicsHook: 'Low Friction',
    recordTime: '00:58.84',
    stars: 4,
    backdrop: '/worlds/rainforest_rush.jpg',
    accent: '#39ff88',
    rail: '#00ff66',
    fog: '#051408',
  },
  glacier_run: {
    id: 'glacier_run',
    name: 'Glacier Run',
    tag: 'TECHNICAL',
    tagColor: 'tertiary',
    physicsHook: 'Zero Friction',
    recordTime: '01:12.45',
    stars: 5,
    backdrop: '/worlds/glacier_run.jpg',
    accent: '#acedff',
    rail: '#4cd7f6',
    fog: '#020818',
  },
  sahara_sprint: {
    id: 'sahara_sprint',
    name: 'Sahara Sprint',
    tag: 'HIGH RISK',
    tagColor: 'secondary',
    physicsHook: 'Mirage Splits',
    recordTime: '00:52.12',
    stars: 4,
    backdrop: '/worlds/sahara_sprint.jpg',
    accent: '#ffc640',
    rail: '#ffaa00',
    fog: '#1a1208',
  },
};

export const WORLD_GRID_ORDER: WorldTrackId[] = [
  'kigali_neon',
  'volcano_descent',
  'rainforest_rush',
  'sahara_sprint',
  'glacier_run',
  'kigali_circuit',
];

export function listWorlds(): WorldMeta[] {
  return WORLD_GRID_ORDER.map((id) => WORLD_CATALOG[id]);
}

/** Server race rotation order (matches track-data). */
export const WORLD_ROTATION: WorldTrackId[] = [
  'kigali_circuit',
  'volcano_descent',
  'rainforest_rush',
  'sahara_sprint',
  'glacier_run',
  'kigali_neon',
];

export function resolveWorldTrackId(trackId: string): WorldTrackId {
  if (trackId in WORLD_CATALOG) {
    return trackId as WorldTrackId;
  }
  return 'kigali_circuit';
}

export function getWorldMeta(trackId: string): WorldMeta {
  return WORLD_CATALOG[resolveWorldTrackId(trackId)];
}
