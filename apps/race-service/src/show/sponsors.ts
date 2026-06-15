import type { ShowSegment, ShowSponsor } from '@marble-circuit/shared-types';

const SPONSORS: ShowSponsor[] = [
  {
    brand: 'MTN Rwanda',
    tagline: 'Pool updates powered by MTN MoMo',
    slot: 'pool',
  },
  {
    brand: 'Kigali Tech Hub',
    tagline: 'Innovation at the speed of marbles',
    slot: 'desk',
  },
  {
    brand: 'Marble Circuit',
    tagline: 'Provably fair · Always live',
    slot: 'ticker',
  },
];

export function pickSponsor(segment: ShowSegment, raceOrdinal: number): ShowSponsor | undefined {
  if (segment === 'DESK') {
    return SPONSORS.find((s) => s.slot === 'desk');
  }
  if (segment === 'RACING' || segment === 'GRID') {
    return raceOrdinal % 2 === 0 ? SPONSORS.find((s) => s.slot === 'pool') : undefined;
  }
  if (segment === 'VENUE' || segment === 'PODIUM') {
    return SPONSORS.find((s) => s.slot === 'ticker');
  }
  return undefined;
}

export function sponsorTickerLine(sponsor: ShowSponsor | undefined): string {
  if (!sponsor) return '';
  return ` · ${sponsor.brand}: ${sponsor.tagline}`;
}
