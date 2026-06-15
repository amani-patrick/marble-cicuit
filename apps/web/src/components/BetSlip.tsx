'use client';

import { useState } from 'react';
import type { Marble } from '@marble-circuit/shared-types';
import { BetType } from '@marble-circuit/shared-types';
import { placeBet } from '@/lib/api';
import styles from './BetSlip.module.css';

interface BetSlipProps {
  raceId: string;
  marbles: Marble[];
  disabled: boolean;
  onBetPlaced: () => void;
}

const BET_TYPES: { type: BetType; label: string }[] = [
  { type: BetType.WIN, label: 'Win' },
  { type: BetType.PLACE, label: 'Place' },
  { type: BetType.SHOW, label: 'Show' },
];

export function BetSlip({ raceId, marbles, disabled, onBetPlaced }: BetSlipProps) {
  const [type, setType] = useState<BetType>(BetType.WIN);
  const [marbleId, setMarbleId] = useState(marbles[0]?.id ?? '');
  const [amount, setAmount] = useState(500);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit() {
    setLoading(true);
    setMessage(null);
    try {
      await placeBet(raceId, {
        type,
        selection: [marbleId],
        amountRwf: amount,
        idempotencyKey: `${raceId}-${type}-${marbleId}-${Date.now()}`,
      });
      setMessage('Bet placed!');
      onBetPlaced();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Bet failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className={styles.slip}>
      <h2 className={styles.title}>Quick bet</h2>
      <div className={styles.types}>
        {BET_TYPES.map((item) => (
          <button
            key={item.type}
            type="button"
            className={type === item.type ? styles.activeType : styles.typeBtn}
            onClick={() => setType(item.type)}
            disabled={disabled}
          >
            {item.label}
          </button>
        ))}
      </div>
      <label className={styles.field}>
        Marble
        <select
          value={marbleId}
          onChange={(e) => setMarbleId(e.target.value)}
          disabled={disabled}
        >
          {marbles.map((m) => (
            <option key={m.id} value={m.id}>
              {m.displayName}
            </option>
          ))}
        </select>
      </label>
      <label className={styles.field}>
        Amount (RWF)
        <input
          type="number"
          min={100}
          step={100}
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          disabled={disabled}
        />
      </label>
      <button
        type="button"
        className={styles.submit}
        onClick={submit}
        disabled={disabled || loading || !marbleId}
      >
        {loading ? 'Placing…' : 'Place bet'}
      </button>
      {message && <p className={styles.message}>{message}</p>}
    </section>
  );
}
