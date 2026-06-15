'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { VerifyResult } from '@marble-circuit/shared-types';
import { verifyRace } from '@/lib/api';
import styles from './page.module.css';

export default function VerifyPage() {
  const params = useParams();
  const raceId = params.id as string;
  const [result, setResult] = useState<VerifyResult | { valid: false; message?: string } | null>(
    null,
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    verifyRace(raceId)
      .then(setResult)
      .catch((err) => setResult({ valid: false, message: String(err) }))
      .finally(() => setLoading(false));
  }, [raceId]);

  return (
    <main className={styles.main}>
      <Link href={`/race/${raceId}`} className={styles.back}>
        ← Back to race
      </Link>
      <h1 className={styles.heading}>Provably fair verify</h1>
      <p className={styles.raceId}>{raceId}</p>

      {loading && <p className={styles.loading}>Running verifier…</p>}

      {!loading && result && (
        <div className={result.valid ? styles.pass : styles.fail}>
          <p className={styles.verdict}>{result.valid ? '✓ Valid' : '✗ Invalid'}</p>
          {'serverSeedHashValid' in result && (
            <p>Seed hash: {result.serverSeedHashValid ? 'matches' : 'mismatch'}</p>
          )}
          {'message' in result && result.message && <p>{result.message}</p>}
          {'expected' in result && result.expected && (
            <div className={styles.order}>
              <h2 className={styles.orderTitle}>Expected order</h2>
              <ol className={styles.orderList}>
                {result.expected.map((r) => (
                  <li key={r.marbleId}>
                    #{r.position} {r.marbleId}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
