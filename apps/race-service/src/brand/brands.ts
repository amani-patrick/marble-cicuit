import type { BrandConfig } from '@marble-circuit/shared-types';

export const BRAND_CATALOG: Record<string, BrandConfig> = {
  marble_circuit: {
    slug: 'marble_circuit',
    circuitName: 'Marble Circuit',
    tagline: 'Provably fair. Always on.',
    primaryColor: '#22d3ee',
    accentColor: '#a855f7',
    logoEmoji: '🏁',
  },
  mtn_rwanda: {
    slug: 'mtn_rwanda',
    circuitName: 'MTN Circuit',
    tagline: 'MoMo-powered sprint league.',
    primaryColor: '#ffcc00',
    accentColor: '#1a1a1a',
    logoEmoji: '📱',
  },
  airtel_rwanda: {
    slug: 'airtel_rwanda',
    circuitName: 'Airtel Circuit',
    tagline: 'Red-hot sprints, every two minutes.',
    primaryColor: '#e4002b',
    accentColor: '#ffffff',
    logoEmoji: '⚡',
  },
  kigali_tv: {
    slug: 'kigali_tv',
    circuitName: 'Kigali TV Circuit',
    tagline: 'Broadcast-ready marble sprint.',
    primaryColor: '#06b6d4',
    accentColor: '#f97316',
    logoEmoji: '📺',
  },
};

export function resolveBrand(slug?: string | null): BrandConfig {
  if (slug && BRAND_CATALOG[slug]) {
    return BRAND_CATALOG[slug];
  }
  return BRAND_CATALOG.marble_circuit;
}

export function brandForCreatorRef(ref?: string | null): BrandConfig {
  if (!ref) return BRAND_CATALOG.marble_circuit;
  if (ref.includes('mtn')) return BRAND_CATALOG.mtn_rwanda;
  if (ref.includes('airtel')) return BRAND_CATALOG.airtel_rwanda;
  if (ref.includes('kigali') || ref.includes('tv')) return BRAND_CATALOG.kigali_tv;
  return BRAND_CATALOG.marble_circuit;
}
