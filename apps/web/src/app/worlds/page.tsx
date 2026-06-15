'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getCurrentRace } from '@/lib/api';
import {
  getWorldMeta,
  listWorlds,
  resolveWorldTrackId,
  type WorldMeta,
} from '@/lib/world-environments/world-catalog';
import styles from './page.module.css';

function Stars({ count }: { count: number }) {
  return (
    <span className={styles.stars} aria-label={`${count} of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={i < count ? styles.starOn : styles.starOff}>
          ★
        </span>
      ))}
    </span>
  );
}

function WorldCard({
  world,
  active,
  featured,
}: {
  world: WorldMeta;
  active: boolean;
  featured?: boolean;
}) {
  const cardClass = [
    styles.card,
    styles[world.tagColor],
    active ? styles.active : '',
    featured ? styles.featured : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article className={cardClass}>
      <img src={world.backdrop} alt={world.name} className={styles.backdrop} />
      <div className={styles.cardOverlay} />
      <div className={styles.cardBody}>
        <div className={styles.cardTop}>
          <div>
            <span className={styles.tag}>{active ? 'LIVE NEXT' : world.tag}</span>
            <h2 className={styles.cardTitle}>{world.name.toUpperCase()}</h2>
          </div>
          <Stars count={world.stars} />
        </div>
        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Physics hook</span>
            <span className={styles.statValue}>{world.physicsHook}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Record time</span>
            <span className={styles.statValue}>{world.recordTime}</span>
          </div>
        </div>
        <Link href="/" className={styles.cardBtn}>
          {active ? 'Watch live sprint →' : 'View in rotation'}
        </Link>
      </div>
    </article>
  );
}

export default function WorldsPage() {
  const worlds = listWorlds();
  const [activeTrack, setActiveTrack] = useState<string>('kigali_neon');

  useEffect(() => {
    getCurrentRace()
      .then((data) => {
        if (data.race?.trackId) {
          setActiveTrack(resolveWorldTrackId(data.race.trackId));
        }
      })
      .catch(() => undefined);
  }, []);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <Link href="/" className={styles.back}>
            ← Lobby
          </Link>
          <h1 className={styles.title}>Select Circuit</h1>
          <p className={styles.sub}>
            Each environment ships unique visuals, hazards, and Gen-Z commentary. The server
            rotates worlds every sprint — jump in when yours goes live.
          </p>
        </div>
      </header>

      <div className={styles.grid}>
        {worlds.map((world, index) => (
          <WorldCard
            key={world.id}
            world={world}
            active={world.id === activeTrack}
            featured={index === 0}
          />
        ))}
      </div>

      <section className={styles.footerStats}>
        <div className={styles.footerStat}>
          <span className={styles.footerLabel}>Total tracks</span>
          <span className={styles.footerValue}>6</span>
        </div>
        <div className={styles.footerStat}>
          <span className={styles.footerLabel}>Rotation</span>
          <span className={styles.footerValue}>Every sprint</span>
        </div>
        <div className={styles.footerStat}>
          <span className={styles.footerLabel}>Active now</span>
          <span className={styles.footerValue}>{getWorldMeta(activeTrack).name}</span>
        </div>
      </section>
    </div>
  );
}
