'use client';

import { useEffect, useState } from 'react';
import type { CameraVoteState, DirectorShotId } from '@marble-circuit/shared-types';
import { castCameraVote, getCameraVote } from '@/lib/api';
import styles from './CameraVotePanel.module.css';

interface CameraVotePanelProps {
  raceId: string;
}

export function CameraVotePanel({ raceId }: CameraVotePanelProps) {
  const [vote, setVote] = useState<CameraVoteState | null>(null);
  const [pending, setPending] = useState<DirectorShotId | null>(null);

  const refresh = () => {
    getCameraVote(raceId)
      .then(setVote)
      .catch(() => undefined);
  };

  useEffect(() => {
    refresh();
    const id = window.setInterval(refresh, 5000);
    return () => window.clearInterval(id);
  }, [raceId]);

  if (!vote?.open || !vote.options.length) {
    return null;
  }

  async function handleVote(shotId: DirectorShotId) {
    setPending(shotId);
    try {
      const next = await castCameraVote(raceId, shotId);
      setVote(next);
    } finally {
      setPending(null);
    }
  }

  return (
    <div className={styles.panel}>
      <p className={styles.title}>Fan cam vote</p>
      <p className={styles.sub}>Pick the broadcast camera for this race (presentation only).</p>
      <div className={styles.options}>
        {vote.options.map((opt) => (
          <button
            key={opt.shotId}
            type="button"
            className={`${styles.option} ${vote.userVote === opt.shotId ? styles.selected : ''}`}
            disabled={pending !== null}
            onClick={() => handleVote(opt.shotId)}
          >
            <span>{opt.label}</span>
            <span className={styles.count}>{opt.votes}</span>
          </button>
        ))}
      </div>
      {vote.leadingShot && (
        <p className={styles.lead}>
          Leading: {vote.options.find((o) => o.shotId === vote.leadingShot)?.label}
        </p>
      )}
    </div>
  );
}
