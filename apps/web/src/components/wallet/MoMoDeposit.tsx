'use client';

import { FormEvent, useState } from 'react';
import { momoDeposit } from '@/lib/api';
import styles from './MoMoDeposit.module.css';

interface MoMoDepositProps {
  onSuccess?: () => void;
}

export function MoMoDeposit({ onSuccess }: MoMoDepositProps) {
  const [phone, setPhone] = useState('078');
  const [amount, setAmount] = useState('5000');
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      const res = await momoDeposit({
        phone,
        amountRwf: Number(amount),
      });
      setStatus(res.message);
      onSuccess?.();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Deposit failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className={styles.panel} onSubmit={handleSubmit}>
      <p className={styles.title}>MTN MoMo (mock)</p>
      <p className={styles.sub}>Instant top-up for demo betting — no real charges.</p>
      <label className={styles.label}>
        Phone
        <input
          className={styles.input}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="078xxxxxxx"
        />
      </label>
      <label className={styles.label}>
        Amount (RWF)
        <input
          className={styles.input}
          type="number"
          min={100}
          max={500000}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </label>
      <button type="submit" className={styles.btn} disabled={loading}>
        {loading ? 'Processing…' : 'Deposit via MoMo'}
      </button>
      {status && <p className={styles.status}>{status}</p>}
    </form>
  );
}
