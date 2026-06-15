'use client';

import styles from './Countdown.module.css';

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function formatSecondsOnly(ms: number): string {
  return String(Math.max(0, Math.ceil(ms / 1000)));
}

interface CountdownProps {
  countdownMs: number;
}

export function Countdown({ countdownMs }: CountdownProps) {
  const critical = countdownMs > 0 && countdownMs <= 3000;
  const finalSecond = countdownMs > 0 && countdownMs <= 1000;

  return (
    <section
      className={`${styles.countdownCard} ${critical ? styles.critical : ''} ${finalSecond ? styles.final : ''}`}
      aria-live="polite"
    >
      {critical && (
        <>
          <span className={styles.burst} aria-hidden />
          <span className={styles.burst2} aria-hidden />
        </>
      )}
      <span className={styles.countdownLabel}>
        {critical ? '🔥 Starting now' : 'Starts in'}
      </span>
      <time className={styles.countdown}>
        {critical ? formatSecondsOnly(countdownMs) : formatCountdown(countdownMs)}
      </time>
      {critical && <span className={styles.criticalHint}>Race launching…</span>}
    </section>
  );
}
