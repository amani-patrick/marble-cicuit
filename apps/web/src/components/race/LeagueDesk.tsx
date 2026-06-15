'use client';

import Link from 'next/link';
import type { MarbleStanding } from '@marble-circuit/shared-types';
import styles from './LeagueDesk.module.css';

interface LeagueDeskProps {
  standings: MarbleStanding[];
  visible: boolean;
}

function formDots(form: number[]): string {
  if (!form.length) return '—';
  return form
    .slice(0, 5)
    .map((p) => (p === 1 ? 'W' : p <= 3 ? 'P' : String(p)))
    .join(' ');
}

export function LeagueDesk({ standings, visible }: LeagueDeskProps) {
  if (!visible || !standings.length) return null;

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <p className={styles.title}>Championship</p>
        <p className={styles.sub}>Season standings · form last 5</p>
      </div>
      <ol className={styles.list}>
        {standings.slice(0, 6).map((row, index) => (
          <li key={row.marbleId} className={styles.row}>
            <span className={styles.rank}>{index + 1}</span>
            <span className={styles.dot} style={{ background: row.colorHex }} />
            <Link href={`/marbles/${row.slug}`} className={styles.name}>
              {row.displayName}
            </Link>
            <span className={styles.pts}>{row.seasonPoints} pts</span>
            <span className={styles.form}>{formDots(row.form)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
