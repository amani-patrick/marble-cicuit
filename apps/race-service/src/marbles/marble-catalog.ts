import type { Marble } from '@marble-circuit/shared-types';

export const MARBLE_CATALOG: Marble[] = [
  {
    id: 'marble_ruby_rush_01',
    slug: 'ruby-rush',
    displayName: 'Ruby Rush',
    colorHex: '#c0392b',
    stats: { acceleration: 2, topSpeed: 4, cornering: 3, recovery: 5, consistency: 3 },
  },
  {
    id: 'marble_sapphire_streak_02',
    slug: 'sapphire-streak',
    displayName: 'Sapphire Streak',
    colorHex: '#2980b9',
    stats: { acceleration: 4, topSpeed: 3, cornering: 4, recovery: 3, consistency: 4 },
  },
  {
    id: 'marble_emerald_edge_03',
    slug: 'emerald-edge',
    displayName: 'Emerald Edge',
    colorHex: '#27ae60',
    stats: { acceleration: 3, topSpeed: 3, cornering: 5, recovery: 3, consistency: 4 },
  },
  {
    id: 'marble_amber_glide_04',
    slug: 'amber-glide',
    displayName: 'Amber Glide',
    colorHex: '#f39c12',
    stats: { acceleration: 3, topSpeed: 4, cornering: 3, recovery: 4, consistency: 3 },
  },
  {
    id: 'marble_obsidian_roll_05',
    slug: 'obsidian-roll',
    displayName: 'Obsidian Roll',
    colorHex: '#2c3e50',
    stats: { acceleration: 2, topSpeed: 5, cornering: 2, recovery: 4, consistency: 5 },
  },
  {
    id: 'marble_ivory_drift_06',
    slug: 'ivory-drift',
    displayName: 'Ivory Drift',
    colorHex: '#ecf0f1',
    stats: { acceleration: 4, topSpeed: 2, cornering: 4, recovery: 3, consistency: 3 },
  },
  {
    id: 'marble_coral_burst_07',
    slug: 'coral-burst',
    displayName: 'Coral Burst',
    colorHex: '#e74c3c',
    stats: { acceleration: 5, topSpeed: 3, cornering: 2, recovery: 2, consistency: 2 },
  },
  {
    id: 'marble_steel_spin_08',
    slug: 'steel-spin',
    displayName: 'Steel Spin',
    colorHex: '#95a5a6',
    stats: { acceleration: 3, topSpeed: 4, cornering: 4, recovery: 4, consistency: 5 },
  },
];

export const DEFAULT_MARBLE_IDS = MARBLE_CATALOG.map((m) => m.id);

export function getMarble(id: string): Marble | undefined {
  return MARBLE_CATALOG.find((m) => m.id === id);
}

export function getMarblesForRace(ids: string[]): Marble[] {
  return ids.map((id) => getMarble(id)).filter((m): m is Marble => Boolean(m));
}
