'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import type { Race, RaceCompletePayload, RaceSyncState } from '@marble-circuit/shared-types';
import { ServerEvents, WS_NAMESPACE } from '@marble-circuit/shared-events';
import { getRaceSync } from '@/lib/api';
import {
  computePlayback,
  computeServerOffsetMs,
  mergeSyncState,
} from '@/lib/race-sync';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3103';

export interface RacePlaybackState {
  sync: RaceSyncState | null;
  race: Race | null;
  frameIndex: number;
  progress: number;
  finished: boolean;
  serverOffsetMs: number;
}

export function useRacePlayback(raceId: string): RacePlaybackState {
  const [sync, setSync] = useState<RaceSyncState | null>(null);
  const [frameIndex, setFrameIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [finished, setFinished] = useState(false);
  const serverOffsetRef = useRef(0);
  const syncRef = useRef<RaceSyncState | null>(null);

  const applySync = useCallback((next: RaceSyncState) => {
    serverOffsetRef.current = computeServerOffsetMs(next.serverNow);
    syncRef.current = next;
    setSync((prev) => mergeSyncState(prev, next));
    const playback = computePlayback(next, serverOffsetRef.current);
    setFrameIndex(playback.frameIndex);
    setProgress(playback.progress);
    setFinished(playback.finished);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      getRaceSync(raceId)
        .then((data) => {
          if (!cancelled) applySync(data);
        })
        .catch(() => undefined);
    };
    load();
    const poll = window.setInterval(load, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(poll);
    };
  }, [raceId, applySync]);

  useEffect(() => {
    const socket = io(`${WS_URL}/${WS_NAMESPACE}`, {
      transports: ['websocket', 'polling'],
    });

    const onSync = (payload: RaceSyncState) => {
      if (payload.raceId === raceId) applySync(payload);
    };

    socket.on(ServerEvents.RACE_RACING, onSync);
    socket.on(ServerEvents.RACE_SYNC, onSync);
    socket.on(ServerEvents.RACE_COMPLETE, (payload: RaceCompletePayload) => {
      if (payload.raceId !== raceId) return;
      applySync({
        raceId: payload.raceId,
        status: payload.race.status,
        serverNow: new Date().toISOString(),
        racingStartedAt: payload.race.racingStartedAt,
        racingEndsAt: payload.race.racingEndsAt,
        telemetryDurationMs: payload.race.telemetryDurationMs,
        telemetryFrameCount: payload.race.telemetryFrameCount,
        telemetryTickHz: payload.race.telemetryTickHz,
        frameIndex: Math.max(0, (payload.race.telemetryFrameCount ?? 1) - 1),
        progress: 1,
        race: payload.race,
      });
    });

    return () => {
      socket.disconnect();
    };
  }, [raceId, applySync]);

  useEffect(() => {
    if (!sync?.racingStartedAt || !sync.racingEndsAt) return;

    let raf = 0;
    const tick = () => {
      const current = syncRef.current;
      if (!current?.racingStartedAt || !current.racingEndsAt) return;
      const playback = computePlayback(current, serverOffsetRef.current);
      setFrameIndex(playback.frameIndex);
      setProgress(playback.progress);
      setFinished(playback.finished);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [sync?.racingStartedAt, sync?.racingEndsAt, sync?.status]);

  return {
    sync,
    race: sync?.race ?? null,
    frameIndex,
    progress,
    finished,
    serverOffsetMs: serverOffsetRef.current,
  };
}
