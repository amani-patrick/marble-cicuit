'use client';

import type { JackpotState } from '@marble-circuit/shared-types';
import styles from './JackpotBanner.module.css';

interface JackpotBannerProps {
  jackpot?: JackpotState;
  compact?: boolean;
}

export function JackpotBanner({ jackpot, compact = false }: JackpotBannerProps) {
  if (!jackpot || jackpot.poolRwf <= 0) return null;

  return (
    <div className={`${styles.banner} ${compact ? styles.compact : ''}`}>
      <span className={styles.label}>Sprint Jackpot</span>
      <span className={styles.amount}>{jackpot.poolRwf.toLocaleString()} RWF</span>
      {!compact && (
        <span className={styles.hint}>
          Hits every {8 - (jackpot.racesSincePayout % 8)} races · WIN tickets share the pool
        </span>
      )}
    </div>
  );
}
