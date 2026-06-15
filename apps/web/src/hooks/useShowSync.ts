'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import type { CommentatorCharacter, JackpotState, MarbleStanding, ShowSponsor, ShowSyncState } from '@marble-circuit/shared-types';
import { ServerEvents, WS_NAMESPACE } from '@marble-circuit/shared-events';
import { getRaceShow } from '@/lib/api';
import { computeServerOffsetMs } from '@/lib/race-sync';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3103';

export function useShowSync(raceId: string) {
  const [show, setShow] = useState<ShowSyncState | null>(null);
  const [visibleCaption, setVisibleCaption] = useState<string | null>(null);
  const [captionStyle, setCaptionStyle] = useState<'normal' | 'hype' | 'winner' | 'meme'>('normal');
  const serverOffsetRef = useRef(0);

  const applyShow = useCallback((next: ShowSyncState) => {
    serverOffsetRef.current = computeServerOffsetMs(next.serverNow);
    setShow(next);

    const caption = next.commentator.caption;
    if (caption) {
      setVisibleCaption(caption.text);
      setCaptionStyle(caption.style);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      getRaceShow(raceId)
        .then((data) => {
          if (!cancelled) applyShow(data);
        })
        .catch(() => undefined);
    };
    load();
    const poll = window.setInterval(load, 3000);
    return () => {
      cancelled = true;
      window.clearInterval(poll);
    };
  }, [raceId, applyShow]);

  useEffect(() => {
    const socket = io(`${WS_URL}/${WS_NAMESPACE}`, {
      transports: ['websocket', 'polling'],
    });
    socket.on(ServerEvents.SHOW_SYNC, (payload: ShowSyncState) => {
      if (payload.raceId === raceId) applyShow(payload);
    });
    return () => {
      socket.disconnect();
    };
  }, [raceId, applyShow]);

  useEffect(() => {
    if (!show?.commentator.caption) return;
    const untilMs = Date.parse(show.commentator.caption.until);
    const tick = () => {
      const serverNow = Date.now() + serverOffsetRef.current;
      if (serverNow >= untilMs) {
        setVisibleCaption(null);
      }
    };
    tick();
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [show?.commentator.caption]);

  const standings: MarbleStanding[] = show?.league?.topStandings ?? [];
  const sponsor: ShowSponsor | undefined = show?.sponsor;
  const jackpot: JackpotState | undefined = show?.jackpot;
  const themeNight = show?.themeNight;
  const brand = show?.brand;
  const chatEnabled = show?.chatEnabled ?? false;
  const cameraVote = show?.cameraVote;

  return {
    show,
    ticker: show?.commentator.ticker ?? '',
    segment: show?.segment ?? 'VENUE',
    shotId: show?.director.shotId ?? 'VENUE_ORBIT',
    focusMarbleIds: show?.director.focusMarbleIds ?? [],
    secondaryFocusMarbleIds: show?.director.secondaryFocusMarbleIds ?? [],
    directorLayout: show?.director.layout ?? 'single',
    transition: show?.director.transition ?? 'ease',
    visibleCaption,
    captionStyle,
    audioCue: show?.commentator.audioCue,
    secondaryAudioCue: show?.commentator.secondaryAudioCue,
    speaker: show?.commentator.speaker as CommentatorCharacter | undefined,
    deskLines: show?.commentator.deskLines ?? [],
    standings,
    sponsor,
    jackpot,
    themeNight,
    brand,
    chatEnabled,
    cameraVote,
    visualTheme: show?.visualTheme ?? 'day',
    commentatorTier: show?.commentator.tier ?? 3,
  };
}
