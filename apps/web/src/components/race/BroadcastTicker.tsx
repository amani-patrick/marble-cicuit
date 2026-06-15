'use client';

import styles from './BroadcastTicker.module.css';

interface BroadcastTickerProps {
  text: string;
}

export function BroadcastTicker({ text }: BroadcastTickerProps) {
  if (!text) return null;

  return (
    <div className={styles.bar}>
      <span className={styles.live}>LIVE</span>
      <div className={styles.track}>
        <span className={styles.text}>{text}</span>
        <span className={styles.text} aria-hidden>
          {text}
        </span>
      </div>
    </div>
  );
}
