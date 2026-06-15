'use client';

import type { WorldMeta } from '@/lib/world-environments/world-catalog';
import styles from './WorldCircuitHero.module.css';

interface WorldCircuitHeroProps {
  world: WorldMeta;
  countdownMs: number;
  status?: string;
  raceId?: string;
}

function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function WorldCircuitHero({
  world,
  countdownMs,
  status,
  raceId,
}: WorldCircuitHeroProps) {
  return (
    <div className={styles.hero}>
      <img src={world.backdrop} alt={world.name} className={styles.backdrop} />
      <div className={styles.overlay} />
      <div className={styles.content}>
        <span className={`${styles.tag} ${styles[world.tagColor]}`}>{world.tag}</span>
        <h2 className={styles.title}>{world.name}</h2>
        <p className={styles.hook}>{world.physicsHook}</p>
        <div className={styles.countdownBlock}>
          <span className={styles.countdownLabel}>Next sprint</span>
          <span className={styles.countdown}>{formatCountdown(countdownMs)}</span>
        </div>
        <div className={styles.meta}>
          {raceId && <span>{raceId}</span>}
          {status && (
            <>
              <span className={styles.dot}>·</span>
              <span>{status}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
