import styles from './BroadcastHud.module.css';

interface BroadcastHudProps {
  raceId: string;
  trackName: string;
  status: string;
  poolRwf: number;
  progress: number;
  compact?: boolean;
}

export function BroadcastHud({
  raceId,
  trackName,
  status,
  poolRwf,
  progress,
  compact,
}: BroadcastHudProps) {
  return (
    <header className={`${styles.hud} ${compact ? styles.compact : ''}`}>
      <div className={styles.left}>
        <span className={styles.liveBadge}>● LIVE</span>
        <div>
          <p className={styles.brand}>Marble Circuit</p>
          <p className={styles.track}>{trackName}</p>
        </div>
      </div>
      <div className={styles.center}>
        <div className={styles.progressTrack}>
          <span className={styles.progressFill} style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
        <span className={styles.progressLabel}>{Math.round(progress * 100)}% complete</span>
      </div>
      <div className={styles.right}>
        <div>
          <p className={styles.metaLabel}>Pool</p>
          <p className={styles.metaValue}>{poolRwf.toLocaleString()} RWF</p>
        </div>
        <div>
          <p className={styles.metaLabel}>Status</p>
          <p className={styles.metaValue}>{status}</p>
        </div>
        {!compact && (
          <div>
            <p className={styles.metaLabel}>Race</p>
            <p className={styles.metaValueMono}>{raceId}</p>
          </div>
        )}
      </div>
    </header>
  );
}
