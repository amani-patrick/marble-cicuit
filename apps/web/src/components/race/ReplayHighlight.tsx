'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { Marble, RaceReplayPackage, TelemetryBlob } from '@marble-circuit/shared-types';
import { getMarbles, getRaceReplay, getTelemetry } from '@/lib/api';
import { RaceScene3D } from '@/components/race/RaceScene3D';
import styles from './ReplayHighlight.module.css';

interface ReplayHighlightProps {
  raceId: string;
  vertical?: boolean;
}

export function ReplayHighlight({ raceId, vertical = false }: ReplayHighlightProps) {
  const [replay, setReplay] = useState<RaceReplayPackage | null>(null);
  const [telemetry, setTelemetry] = useState<TelemetryBlob | null>(null);
  const [marbles, setMarbles] = useState<Marble[]>([]);
  const [frameIndex, setFrameIndex] = useState(0);

  useEffect(() => {
    getRaceReplay(raceId).then(setReplay).catch(() => undefined);
    getTelemetry(raceId)
      .then((data) => setTelemetry(data.telemetry))
      .catch(() => undefined);
    getMarbles()
      .then((data) => setMarbles(data.marbles))
      .catch(() => undefined);
  }, [raceId]);

  const lineup = useMemo(
    () => marbles.filter((m) => replay?.results.some((r) => r.marbleId === m.id)),
    [marbles, replay?.results],
  );

  useEffect(() => {
    if (!replay || !telemetry) return;
    let raf = 0;
    const tickHz = replay.telemetryTickHz ?? telemetry.tickHz ?? 15;
    const intervalMs = 1000 / tickHz;
    let last = 0;
    let idx = replay.highlight.frameStart;

    const loop = (now: number) => {
      if (now - last >= intervalMs) {
        last = now;
        idx += 1;
        if (idx > replay.highlight.frameEnd) {
          idx = replay.highlight.frameStart;
        }
        setFrameIndex(idx);
      }
      raf = requestAnimationFrame(loop);
    };

    setFrameIndex(replay.highlight.frameStart);
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [replay, telemetry]);

  if (!replay) {
    return <p className={styles.loading}>Loading replay…</p>;
  }

  const progress =
    replay.highlight.frameEnd > replay.highlight.frameStart
      ? (frameIndex - replay.highlight.frameStart) /
        (replay.highlight.frameEnd - replay.highlight.frameStart)
      : 1;

  return (
    <div className={`${styles.shell} ${vertical ? styles.vertical : ''}`}>
      <div className={styles.meta}>
        <p className={styles.badge}>{replay.isUpset ? 'UPSET WIN' : 'FINISH HIGHLIGHT'}</p>
        <h1 className={styles.winner} style={{ color: replay.winnerColorHex }}>
          {replay.winnerName}
        </h1>
        <p className={styles.gap}>
          Gap {replay.finishGap}ms · {Math.round(replay.highlight.durationMs / 1000)}s clip
        </p>
      </div>

      <div className={styles.player}>
        <RaceScene3D
          telemetry={telemetry}
          marbles={lineup}
          frameIndex={frameIndex}
          raceProgress={replay.highlight.progressStart + progress * 0.15}
          shotId="FINISH_LOW"
          focusMarbleIds={[replay.winnerMarbleId]}
          transition="ease"
        />
      </div>

      <div className={styles.actions}>
        <Link href={replay.verifyUrl} className={styles.btn}>
          Verify race
        </Link>
        <Link href={`/race/${raceId}`} className={styles.btnSecondary}>
          Full broadcast
        </Link>
      </div>
    </div>
  );
}
