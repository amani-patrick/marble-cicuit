import type { Marble } from '@marble-circuit/shared-types';
import styles from './LiveLeaderboard.module.css';

export interface LeaderEntry {
  marbleId: string;
  name: string;
  color: string;
  progress: number;
  rank: number;
}

interface LiveLeaderboardProps {
  entries: LeaderEntry[];
  highlightId?: string;
}

export function LiveLeaderboard({ entries, highlightId }: LiveLeaderboardProps) {
  return (
    <aside className={styles.panel}>
      <div className={styles.header}>
        <span className={styles.liveDot} />
        <span>Live standings</span>
      </div>
      <ol className={styles.list}>
        {entries.map((entry) => (
          <li
            key={entry.marbleId}
            className={`${styles.row} ${entry.marbleId === highlightId ? styles.highlight : ''}`}
          >
            <span className={styles.rank}>P{entry.rank}</span>
            <span className={styles.dot} style={{ background: entry.color, boxShadow: `0 0 12px ${entry.color}` }} />
            <span className={styles.name}>{entry.name}</span>
            <span className={styles.barWrap}>
              <span className={styles.bar} style={{ width: `${Math.round(entry.progress * 100)}%`, background: entry.color }} />
            </span>
          </li>
        ))}
      </ol>
    </aside>
  );
}

export function buildLeaderboard(
  marbles: Marble[],
  progressById: Record<string, number>,
): LeaderEntry[] {
  return marbles
    .map((m) => ({
      marbleId: m.id,
      name: m.displayName,
      color: m.colorHex,
      progress: progressById[m.id] ?? 0,
      rank: 0,
    }))
    .sort((a, b) => b.progress - a.progress)
    .map((entry, i) => ({ ...entry, rank: i + 1 }));
}
