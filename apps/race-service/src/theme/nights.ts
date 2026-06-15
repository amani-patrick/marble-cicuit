import type { ThemeNightId } from '@marble-circuit/shared-types';

const KIGALI_TZ = 'Africa/Kigali';

function weekdayInKigali(date: Date): number {
  const label = new Intl.DateTimeFormat('en-US', {
    timeZone: KIGALI_TZ,
    weekday: 'short',
  }).format(date);
  const map: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return map[label] ?? date.getUTCDay();
}

export interface ResolvedThemeNight {
  id: ThemeNightId;
  label: string;
  description: string;
  pointsMultiplier: number;
  trackId?: string;
}

export function resolveThemeNight(scheduledAt: Date): ResolvedThemeNight {
  const day = weekdayInKigali(scheduledAt);

  if (day === 5) {
    return {
      id: 'neon_friday',
      label: 'Neon Friday',
      description: 'Night circuit under the lights — Kigali Neon track all evening.',
      pointsMultiplier: 1,
      trackId: 'kigali_neon',
    };
  }

  if (day === 0) {
    return {
      id: 'championship_sunday',
      label: 'Championship Sunday',
      description: 'Double league points on the championship grid.',
      pointsMultiplier: 2,
    };
  }

  if (day === 3) {
    return {
      id: 'verify_wednesday',
      label: 'Verify Wednesday',
      description: 'Every finish is provably fair — share the verify link.',
      pointsMultiplier: 1,
    };
  }

  return {
    id: 'standard',
    label: 'Sprint League',
    description: 'Standard sprint — new grid every two minutes.',
    pointsMultiplier: 1,
  };
}

export function themeNightById(id: ThemeNightId): {
  id: ThemeNightId;
  label: string;
  description: string;
  pointsMultiplier: number;
} {
  switch (id) {
    case 'neon_friday':
      return {
        id,
        label: 'Neon Friday',
        description: 'Night circuit under the lights.',
        pointsMultiplier: 1,
      };
    case 'championship_sunday':
      return {
        id,
        label: 'Championship Sunday',
        description: 'Double league points today.',
        pointsMultiplier: 2,
      };
    case 'verify_wednesday':
      return {
        id,
        label: 'Verify Wednesday',
        description: 'Provably fair — verify every result.',
        pointsMultiplier: 1,
      };
    default:
      return {
        id: 'standard',
        label: 'Sprint League',
        description: 'Standard sprint racing.',
        pointsMultiplier: 1,
      };
  }
}
