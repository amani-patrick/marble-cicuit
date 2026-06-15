'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getMarbleProfile } from '@/lib/api';
import type { MarbleProfile } from '@marble-circuit/shared-types';
import styles from './page.module.css';

interface MarbleProfilePageProps {
  params: { slug: string };
}

export default function MarbleProfilePage({ params }: MarbleProfilePageProps) {
  const [profile, setProfile] = useState<MarbleProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMarbleProfile(params.slug)
      .then(setProfile)
      .catch(() => setError('Marble not found'));
  }, [params.slug]);

  if (error) {
    return (
      <div className={styles.page}>
        <p>{error}</p>
        <Link href="/">← Lobby</Link>
      </div>
    );
  }

  if (!profile) {
    return <div className={styles.page}>Loading profile…</div>;
  }

  const { standing } = profile;

  return (
    <div className={styles.page}>
      <Link href="/" className={styles.back}>
        ← Back to lobby
      </Link>

      <header className={styles.hero}>
        <span className={styles.marble} style={{ background: profile.colorHex }} />
        <div>
          <p className={styles.eyebrow}>Marble profile</p>
          <h1>{profile.displayName}</h1>
          <p className={styles.meta}>
            {standing.seasonPoints} pts · {standing.wins} wins ·{' '}
            {(standing.winRate * 100).toFixed(0)}% win rate
          </p>
        </div>
      </header>

      <section className={styles.grid}>
        <div className={styles.card}>
          <h2>Stats</h2>
          <ul>
            <li>Acceleration {profile.stats.acceleration}</li>
            <li>Top speed {profile.stats.topSpeed}</li>
            <li>Cornering {profile.stats.cornering}</li>
            <li>Recovery {profile.stats.recovery}</li>
            <li>Consistency {profile.stats.consistency}</li>
          </ul>
        </div>

        <div className={styles.card}>
          <h2>Season</h2>
          <ul>
            <li>Races {standing.racesRun}</li>
            <li>Podiums {standing.podiums}</li>
            <li>Form {standing.form.map((p) => `P${p}`).join(' · ') || '—'}</li>
          </ul>
        </div>

        <div className={styles.card}>
          <h2>Recent races</h2>
          <ul>
            {profile.recentRaces.length === 0 && <li>No finishes recorded yet.</li>}
            {profile.recentRaces.map((race) => (
              <li key={race.raceId}>
                <Link href={`/race/${race.raceId}/replay`}>
                  {race.raceId} — P{race.position}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
