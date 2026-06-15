'use client';

import styles from './BroadcastCaption.module.css';

interface BroadcastCaptionProps {
  text: string | null;
  style?: 'normal' | 'hype' | 'winner' | 'meme';
  segment?: string;
  speaker?: string;
}

export function BroadcastCaption({ text, style = 'normal', segment, speaker }: BroadcastCaptionProps) {
  if (!text) return null;

  return (
    <div className={styles.wrap} aria-live="polite">
      {segment && <span className={styles.segment}>{segment}</span>}
      {speaker && <span className={styles.speaker}>{speaker}</span>}
      <p className={`${styles.line} ${styles[style]}`}>{text}</p>
    </div>
  );
}
