import type { CSSProperties } from 'react';
import type { Marble } from '@marble-circuit/shared-types';
import styles from './MarbleLineup.module.css';

interface MarbleLineupProps {
  marbles: Marble[];
}

export function MarbleLineup({ marbles }: MarbleLineupProps) {
  return (
    <div className={styles.grid}>
      {marbles.map((marble) => (
        <div key={marble.id} className={styles.chip} style={{ '--marble-color': marble.colorHex } as CSSProperties}>
          <span className={styles.sphere} />
          <span className={styles.name}>{marble.displayName}</span>
        </div>
      ))}
    </div>
  );
}
