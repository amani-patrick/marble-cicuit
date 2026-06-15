import type { MarbleOddsLine } from '@marble-circuit/shared-types';
import styles from './BroadcastHud.module.css';

interface BroadcastHudProps {
  raceId: string;
  trackName: string;
  status: string;
  poolRwf: number;
  progress: number;
  oddsPhase?: 'pool' | 'indicative';
  topOdds?: MarbleOddsLine[];
  marbleNames?: Record<string, string>;
  compact?: boolean;
}

function formatOdds(value: number | undefined): string {
  if (!value) return '—';
  return `${value.toFixed(2)}×`;
}

export function BroadcastHud({
  raceId,
  trackName,
  status,
  poolRwf,
  progress,
  oddsPhase,
  topOdds = [],
  marbleNames = {},
  compact,
}: BroadcastHudProps) {
  const sorted = [...topOdds]
    .filter((line) => line.win)
    .sort((a, b) => (a.win ?? 99) - (b.win ?? 99))
    .slice(0, 3);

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
        {sorted.length > 0 && (
          <div className={styles.oddsStrip}>
            <span className={styles.oddsLabel}>
              {oddsPhase === 'indicative' ? 'Indicative WIN' : 'Pool WIN'}
            </span>
            {sorted.map((line) => (
              <span key={line.marbleId} className={styles.oddsChip}>
                {marbleNames[line.marbleId] ?? line.marbleId} {formatOdds(line.win)}
              </span>
            ))}
          </div>
        )}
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
