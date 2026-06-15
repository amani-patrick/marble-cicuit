'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import type { RaceOddsState, RacePoolUpdatePayload } from '@marble-circuit/shared-types';
import { BetType } from '@marble-circuit/shared-types';
import { ServerEvents, WS_NAMESPACE } from '@marble-circuit/shared-events';
import { getRaceOdds } from '@/lib/api';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3103';

export function useRaceOdds(raceId: string | undefined, enabled = true) {
  const [odds, setOdds] = useState<RaceOddsState | null>(null);

  const applyOdds = useCallback((next: RaceOddsState) => {
    setOdds(next);
  }, []);

  useEffect(() => {
    if (!raceId || !enabled) return;
    let cancelled = false;
    const load = () => {
      getRaceOdds(raceId)
        .then((data) => {
          if (!cancelled && data.odds) applyOdds(data.odds);
        })
        .catch(() => undefined);
    };
    load();
    const poll = window.setInterval(load, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(poll);
    };
  }, [raceId, enabled, applyOdds]);

  useEffect(() => {
    if (!raceId || !enabled) return;
    const socket = io(`${WS_URL}/${WS_NAMESPACE}`, {
      transports: ['websocket', 'polling'],
    });
    socket.on(ServerEvents.RACE_POOL_UPDATE, (payload: RacePoolUpdatePayload) => {
      if (payload.raceId === raceId) applyOdds(payload.odds);
    });
    return () => {
      socket.disconnect();
    };
  }, [raceId, enabled, applyOdds]);

  function oddsForMarble(marbleId: string, type: BetType = BetType.WIN): number | undefined {
    const line = odds?.lines.find((l) => l.marbleId === marbleId);
    if (!line) return undefined;
    if (type === BetType.WIN) return line.win;
    if (type === BetType.PLACE) return line.place;
    return line.show;
  }

  return { odds, oddsForMarble };
}
