'use client';

import styles from './SponsorBanner.module.css';
import type { ShowSponsor } from '@marble-circuit/shared-types';

interface SponsorBannerProps {
  sponsor?: ShowSponsor;
}

export function SponsorBanner({ sponsor }: SponsorBannerProps) {
  if (!sponsor) return null;

  return (
    <div className={styles.banner}>
      <span className={styles.label}>Presented by</span>
      <span className={styles.brand}>{sponsor.brand}</span>
      <span className={styles.tag}>{sponsor.tagline}</span>
    </div>
  );
}
