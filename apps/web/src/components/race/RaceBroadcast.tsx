'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type {
  CommentatorCharacter,
  Marble,
  RaceCompletePayload,
  RaceResult,
  TelemetryBlob,
} from '@marble-circuit/shared-types';
import { RaceStatus } from '@marble-circuit/shared-types';
import { io } from 'socket.io-client';
import { ServerEvents, WS_NAMESPACE } from '@marble-circuit/shared-events';
import { getMarbles, getTelemetry, getWalletBalance } from '@/lib/api';
import { useRacePlayback } from '@/hooks/useRacePlayback';
import { useShowSync } from '@/hooks/useShowSync';
import { useRaceOdds } from '@/hooks/useRaceOdds';
import { buildCircuitPath, projectMarbles } from '@/lib/race-canvas';
import { formatSegmentLabel } from '@/lib/director-shots';
import { getWorldMeta } from '@/lib/world-environments/world-catalog';
import { RaceScene3D } from '@/components/race/RaceScene3D';
import { BroadcastCaption } from '@/components/race/BroadcastCaption';
import { BroadcastTicker } from '@/components/race/BroadcastTicker';
import { BroadcastVoice } from '@/components/race/BroadcastVoice';
import { LeagueDesk } from '@/components/race/LeagueDesk';
import { SponsorBanner } from '@/components/race/SponsorBanner';
import { JackpotBanner } from '@/components/race/JackpotBanner';
import { RaceChat } from '@/components/race/RaceChat';
import { CameraVotePanel } from '@/components/race/CameraVotePanel';
import { BroadcastHud } from '@/components/race/BroadcastHud';
import { LiveLeaderboard, buildLeaderboard } from '@/components/race/LiveLeaderboard';
import styles from './RaceBroadcast.module.css';

const SPEAKER_LABELS: Record<CommentatorCharacter, string> = {
  amara: 'Amara · Play-by-play',
  jean_pierre: 'Jean-Pierre · Analyst',
  circuit_control: 'Circuit Control',
};

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3103';

interface RaceBroadcastProps {
  raceId: string;
  obsMode?: boolean;
}

export function RaceBroadcast({ raceId, obsMode = false }: RaceBroadcastProps) {
  const { race, frameIndex, progress, finished } = useRacePlayback(raceId);
  const {
    show,
    ticker,
    segment,
    shotId,
    focusMarbleIds,
    secondaryFocusMarbleIds,
    directorLayout,
    transition,
    visibleCaption,
    captionStyle,
    audioCue,
    secondaryAudioCue,
    speaker,
    standings,
    sponsor,
    jackpot,
    visualTheme,
    chatEnabled,
    brand,
    themeNight,
  } = useShowSync(raceId);
  const { odds } = useRaceOdds(raceId, true);
  const [telemetry, setTelemetry] = useState<TelemetryBlob | null>(null);
  const [marbles, setMarbles] = useState<Marble[]>([]);
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    getMarbles()
      .then((data) => setMarbles(data.marbles))
      .catch(() => undefined);
    refreshBalance();
  }, [raceId]);

  function refreshBalance() {
    if (obsMode) return;
    getWalletBalance()
      .then((w) => setBalance(w.balanceRwf))
      .catch(() => undefined);
  }

  useEffect(() => {
    let cancelled = false;
    const loadTelemetry = () => {
      getTelemetry(raceId)
        .then((data) => {
          if (!cancelled && data.telemetry) setTelemetry(data.telemetry);
        })
        .catch(() => undefined);
    };
    loadTelemetry();
    const poll = window.setInterval(loadTelemetry, 3000);
    return () => {
      cancelled = true;
      window.clearInterval(poll);
    };
  }, [raceId]);

  useEffect(() => {
    const socket = io(`${WS_URL}/${WS_NAMESPACE}`, { transports: ['websocket', 'polling'] });
    socket.on(ServerEvents.RACE_COMPLETE, (payload: RaceCompletePayload) => {
      if (payload.raceId === raceId) {
        refreshBalance();
      }
    });
    return () => {
      socket.disconnect();
    };
  }, [raceId, obsMode]);

  const lineup = useMemo(
    () => marbles.filter((m) => race?.marbleIds.includes(m.id)),
    [marbles, race?.marbleIds],
  );

  const leaderProgress = useMemo(() => {
    if (!telemetry || !lineup.length) return progress;
    const path = buildCircuitPath(960, 540);
    const projected = projectMarbles(telemetry, lineup, frameIndex, path);
    return projected[0]?.progress ?? progress;
  }, [telemetry, lineup, frameIndex, progress]);

  const progressById = useMemo(() => {
    if (!telemetry || !lineup.length) return {};
    const path = buildCircuitPath(960, 540);
    const projected = projectMarbles(telemetry, lineup, frameIndex, path);
    return Object.fromEntries(projected.map((p) => [p.id, p.progress]));
  }, [telemetry, lineup, frameIndex]);

  const marbleNames = useMemo(
    () => Object.fromEntries(lineup.map((m) => [m.id, m.displayName])),
    [lineup],
  );

  const leaderboard = buildLeaderboard(lineup, progressById);
  const results: RaceResult[] = race?.results ?? [];
  const showWinner = finished || race?.status === RaceStatus.COMPLETE;

  return (
    <div className={`${styles.shell} ${obsMode ? styles.obs : ''}`}>
      {!obsMode && (
        <nav className={styles.nav}>
          <Link href="/" className={styles.navLink}>
            ← Back to lobby
          </Link>
          <div className={styles.navLinks}>
            <Link href={`/race/${raceId}/broadcast`} className={styles.obsLink}>
              OBS / Stream view
            </Link>
            <Link href={`/race/${raceId}/verify`} className={styles.navLink}>
              Verify
            </Link>
            {showWinner && (
              <Link href={`/race/${raceId}/replay`} className={styles.navLink}>
                Replay clip
              </Link>
            )}
          </div>
        </nav>
      )}

      <BroadcastHud
        raceId={raceId}
        trackName={getWorldMeta(race?.trackId ?? 'kigali_circuit').name}
        status={segment || race?.status || 'Loading'}
        poolRwf={race?.totalPoolRwf ?? 0}
        progress={leaderProgress}
        oddsPhase={odds?.phase}
        topOdds={odds?.lines}
        marbleNames={marbleNames}
        compact={obsMode}
      />
      {!obsMode && themeNight && themeNight.id !== 'standard' && (
        <p className={styles.themeBanner}>
          {themeNight.label}
          {themeNight.pointsMultiplier > 1 ? ` · ${themeNight.pointsMultiplier}× points` : ''}
        </p>
      )}

      <BroadcastTicker text={ticker} />
      {!obsMode && <JackpotBanner jackpot={jackpot} compact />}
      <BroadcastVoice
        cue={audioCue}
        secondaryCue={secondaryAudioCue}
        serverNow={show?.serverNow}
        enabled={!obsMode}
      />

      <div className={styles.stage}>
        <div className={styles.canvasWrap}>
          <SponsorBanner sponsor={sponsor} />
          <LeagueDesk standings={standings} visible={segment === 'DESK'} />
          <RaceScene3D
            telemetry={telemetry}
            marbles={lineup}
            frameIndex={frameIndex}
            raceProgress={leaderProgress}
            trackId={race?.trackId}
            shotId={shotId}
            focusMarbleIds={focusMarbleIds}
            secondaryFocusMarbleIds={secondaryFocusMarbleIds}
            transition={transition}
            visualTheme={visualTheme}
          />
          {(shotId === 'SPLIT_CAM' || shotId === 'JUNCTION_MERGE') && (
            <div className={styles.junctionBadge}>
              {shotId === 'SPLIT_CAM' ? 'SPLIT COVERAGE · ALT ROUTE' : 'JUNCTION MERGE'}
              {directorLayout === 'split' ? ' · PiP' : ''}
            </div>
          )}
          <BroadcastCaption
            text={visibleCaption}
            style={captionStyle}
            segment={formatSegmentLabel(segment)}
            speaker={speaker ? SPEAKER_LABELS[speaker] : undefined}
          />
          {shotId === 'STATS_CARD' && race && (
            <div className={styles.statsCard}>
              <p className={styles.statsTitle}>Race summary</p>
              <p>Pool {race.totalPoolRwf.toLocaleString()} RWF</p>
              {standings.slice(0, 3).map((s, i) => (
                <p key={s.marbleId}>
                  #{i + 1} {s.displayName} — {s.seasonPoints} pts
                </p>
              ))}
              <Link href={`/race/${raceId}/replay`} className={styles.replayLink}>
                Watch 15s highlight →
              </Link>
            </div>
          )}
          {!telemetry && (
            <div className={styles.loadingOverlay}>
              <span className={styles.spinner} />
              <p>Loading race telemetry…</p>
            </div>
          )}
          {showWinner && results[0] && (
            <div className={styles.winnerBanner}>
              <span className={styles.winnerLabel}>Winner</span>
              <span className={styles.winnerName}>
                {lineup.find((m) => m.id === results[0].marbleId)?.displayName ?? results[0].marbleId}
              </span>
            </div>
          )}
        </div>
        <aside className={styles.rail}>
          <LiveLeaderboard entries={leaderboard} />
          {!obsMode && (
            <>
              <CameraVotePanel raceId={raceId} />
              <RaceChat raceId={raceId} enabled={chatEnabled} />
              {brand && (
                <p className={styles.brandFoot}>
                  {brand.logoEmoji} {brand.circuitName}
                </p>
              )}
            </>
          )}
        </aside>
      </div>

      {!obsMode && balance !== null && (
        <p className={styles.balance}>Your balance: {balance.toLocaleString()} RWF</p>
      )}
    </div>
  );
}
