'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { captureCreatorRefFromUrl } from '@/lib/creator-ref';
import { applyBrandCssVars, captureBrandFromUrl } from '@/lib/brand';
import { getCurrentRace, getCreatorProfile, getBrand } from '@/lib/api';
import type { BrandConfig, CreatorProfile, Race } from '@marble-circuit/shared-types';
import { RaceBroadcast } from '@/components/race/RaceBroadcast';
import styles from './page.module.css';

export default function EmbedPage() {
  const [race, setRace] = useState<Race | null>(null);
  const [creator, setCreator] = useState<CreatorProfile | null>(null);
  const [brand, setBrand] = useState<BrandConfig | null>(null);

  useEffect(() => {
    const ref = captureCreatorRefFromUrl();
    const brandSlug = captureBrandFromUrl();
    getBrand(brandSlug ?? undefined)
      .then((b) => {
        setBrand(b);
        applyBrandCssVars(b.primaryColor, b.accentColor);
      })
      .catch(() => undefined);
    if (ref) {
      getCreatorProfile(ref).then(setCreator).catch(() => undefined);
    }
    getCurrentRace()
      .then((data) => setRace(data.race))
      .catch(() => undefined);
  }, []);

  if (!race) {
    return <div className={styles.loading}>Loading embed…</div>;
  }

  return (
    <div className={styles.shell}>
      <header className={styles.bar}>
        <span className={styles.brand}>
          {brand?.logoEmoji ? `${brand.logoEmoji} ` : ''}
          {brand?.circuitName ?? 'Marble Circuit'} Embed
        </span>
        {creator && (
          <span className={styles.creator}>
            via {creator.displayName} · {creator.revSharePercent}% rev share
          </span>
        )}
        <Link href={`/?ref=${creator?.ref ?? ''}`} className={styles.link}>
          Open full lobby
        </Link>
      </header>
      <RaceBroadcast raceId={race.id} obsMode />
    </div>
  );
}
