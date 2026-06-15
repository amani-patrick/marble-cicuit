'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import type {
  BrandConfig,
  CurrentRaceResponse,
  JackpotState,
  Marble,
  Race,
  RaceCompletePayload,
  RaceRacingPayload,
  RaceScheduledPayload,
  RaceSimulatedPayload,
  RaceSyncState,
  WalletBalance,
} from '@marble-circuit/shared-types';
import { RaceStatus } from '@marble-circuit/shared-types';
import { ServerEvents, WS_NAMESPACE } from '@marble-circuit/shared-events';
import { getCurrentRace, getJackpot, getMarbles, getWalletBalance, getBrand } from '@/lib/api';
import { captureCreatorRefFromUrl } from '@/lib/creator-ref';
import { applyBrandCssVars, captureBrandFromUrl } from '@/lib/brand';
import { computeServerOffsetMs } from '@/lib/race-sync';
import { Countdown } from '@/components/Countdown';
import { BetSlip } from '@/components/BetSlip';
import { MarbleLineup } from '@/components/MarbleLineup';
import { JackpotBanner } from '@/components/race/JackpotBanner';
import { RaceChat } from '@/components/race/RaceChat';
import { CameraVotePanel } from '@/components/race/CameraVotePanel';
import { MoMoDeposit } from '@/components/wallet/MoMoDeposit';
import styles from './page.module.css';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3103';

export default function LobbyPage() {
  const router = useRouter();
  const [race, setRace] = useState<Race | null>(null);
  const [countdownMs, setCountdownMs] = useState(0);
  const [connected, setConnected] = useState(false);
  const [scheduledAt, setScheduledAt] = useState<string | null>(null);
  const [marbles, setMarbles] = useState<Marble[]>([]);
  const [wallet, setWallet] = useState<WalletBalance | null>(null);
  const [jackpot, setJackpot] = useState<JackpotState | null>(null);
  const [brand, setBrand] = useState<BrandConfig | null>(null);
  const serverOffsetRef = useRef(0);

  const refreshWallet = useCallback(() => {
    getWalletBalance()
      .then(setWallet)
      .catch(() => undefined);
  }, []);

  const applyRace = useCallback(
    (payload: RaceScheduledPayload | CurrentRaceResponse) => {
      if (!payload.race) return;
      if ('serverNow' in payload && payload.serverNow) {
        serverOffsetRef.current = computeServerOffsetMs(payload.serverNow);
      }
      setRace(payload.race);
      setScheduledAt(payload.race.scheduledAt);
      setCountdownMs(payload.startsInMs);
      if (payload.race.status === RaceStatus.RACING) {
        router.push(`/race/${payload.race.id}`);
      }
    },
    [router],
  );

  useEffect(() => {
    captureCreatorRefFromUrl();
    const brandSlug = captureBrandFromUrl();
    getBrand(brandSlug ?? undefined)
      .then((b) => {
        setBrand(b);
        applyBrandCssVars(b.primaryColor, b.accentColor);
      })
      .catch(() => undefined);
    getCurrentRace().then(applyRace).catch(() => undefined);
    getJackpot().then(setJackpot).catch(() => undefined);
    getMarbles()
      .then((data) => setMarbles(data.marbles))
      .catch(() => undefined);
    refreshWallet();
  }, [applyRace, refreshWallet]);

  useEffect(() => {
    const socket: Socket = io(`${WS_URL}/${WS_NAMESPACE}`, {
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on(ServerEvents.RACE_SCHEDULED, (payload: RaceScheduledPayload) => {
      applyRace(payload);
    });
    socket.on(ServerEvents.RACE_SIMULATED, (payload: RaceSimulatedPayload) => {
      router.push(`/race/${payload.raceId}`);
    });
    socket.on(ServerEvents.RACE_RACING, (payload: RaceRacingPayload) => {
      if (payload.raceId) router.push(`/race/${payload.raceId}`);
    });
    socket.on(ServerEvents.RACE_SYNC, (payload: RaceSyncState) => {
      if (payload.status === RaceStatus.RACING && payload.raceId) {
        router.push(`/race/${payload.raceId}`);
      }
    });
    socket.on(ServerEvents.RACE_COMPLETE, (_payload: RaceCompletePayload) => {
      refreshWallet();
    });

    return () => {
      socket.disconnect();
    };
  }, [applyRace, refreshWallet, router]);

  useEffect(() => {
    if (!scheduledAt) return;
    const target = new Date(scheduledAt).getTime();
    const tick = () => {
      const serverNow = Date.now() + serverOffsetRef.current;
      const remaining = Math.max(0, target - serverNow);
      setCountdownMs(remaining);
      if (remaining === 0 && race?.id) {
        router.push(`/race/${race.id}`);
      }
    };
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [scheduledAt, race?.id, router]);

  const lineup = useMemo(
    () => marbles.filter((m) => race?.marbleIds.includes(m.id)),
    [marbles, race?.marbleIds],
  );

  const bettingOpen = race?.status === RaceStatus.BETTING_OPEN;
  const trackName = race?.trackId.replace(/_/g, ' ') ?? 'Kigali Circuit';
  const circuitName = brand?.circuitName ?? 'Marble Circuit';
  const themeLabel =
    race?.themeNight && race.themeNight !== 'standard'
      ? race.themeNight.replace(/_/g, ' ')
      : null;

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <div className={styles.brandBlock}>
          <p className={styles.eyebrow}>
            {brand?.logoEmoji ? `${brand.logoEmoji} ` : ''}
            {circuitName}
          </p>
          <h1 className={styles.logo}>Live Sprint</h1>
          {brand?.tagline && <p className={styles.tagline}>{brand.tagline}</p>}
        </div>
        <div className={styles.topStats}>
          <div>
            <span className={styles.statLabel}>Balance</span>
            <span className={styles.statValue}>
              {wallet ? `${wallet.balanceRwf.toLocaleString()} RWF` : '—'}
            </span>
          </div>
          <div>
            <span className={styles.statLabel}>Feed</span>
            <span className={connected ? styles.live : styles.offline}>
              {connected ? '● Live' : 'Connecting…'}
            </span>
          </div>
        </div>
      </header>

      <main className={styles.grid}>
        <section className={styles.hero}>
          <div className={styles.heroGlow} />
          <p className={styles.trackTag}>
            {trackName} · 8 marbles · Sprint
            {race?.pointsMultiplier && race.pointsMultiplier > 1
              ? ` · ${race.pointsMultiplier}× league points`
              : ''}
          </p>
          {themeLabel && (
            <p className={styles.themeNight}>{themeLabel.replace(/\b\w/g, (c) => c.toUpperCase())}</p>
          )}
          <Countdown countdownMs={countdownMs} />
          <div className={styles.raceMeta}>
            <span>{race?.id ?? 'Waiting for race…'}</span>
            <span className={styles.dot}>·</span>
            <span>{race?.status ?? '—'}</span>
          </div>
          {lineup.length > 0 && (
            <div className={styles.lineupSection}>
              <p className={styles.lineupTitle}>Starting grid</p>
              <MarbleLineup marbles={lineup} />
            </div>
          )}
          {race && (
            <Link href={`/race/${race.id}`} className={styles.watchBtn}>
              Enter broadcast →
            </Link>
          )}
        </section>

        <aside className={styles.side}>
          <JackpotBanner jackpot={jackpot ?? undefined} />
          <MoMoDeposit onSuccess={refreshWallet} />
          {race && <RaceChat raceId={race.id} enabled={bettingOpen} />}
          {race && <CameraVotePanel raceId={race.id} />}
          {race && lineup.length > 0 && (
            <BetSlip
              raceId={race.id}
              marbles={lineup}
              disabled={!bettingOpen}
              onBetPlaced={refreshWallet}
            />
          )}
          <div className={styles.streamTip}>
            <p className={styles.tipTitle}>Streaming?</p>
            <p className={styles.tipBody}>
              Open the OBS view for a clean 16:9 overlay with live standings — no nav chrome.
            </p>
            {race && (
              <>
                <Link href={`/race/${race.id}/broadcast`} className={styles.tipLink}>
                  Open stream view
                </Link>
                <Link href={`/embed?ref=stream_demo`} className={styles.tipLink}>
                  Creator embed
                </Link>
              </>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}
