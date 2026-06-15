import type {
  Marble,
  MarbleStanding,
  RaceResult,
  ShowAudioCue,
  ShowCaption,
  ShowSegment,
} from '@marble-circuit/shared-types';
import { formatCountdown } from './segments';

function statCallout(marble: Marble): string {
  const s = marble.stats;
  const ranked = [
    { label: 'fastest off the line', val: s.acceleration },
    { label: 'top speed merchant', val: s.topSpeed },
    { label: 'corner specialist', val: s.cornering },
    { label: 'recovery expert', val: s.recovery },
    { label: 'consistent finisher', val: s.consistency },
  ].sort((a, b) => b.val - a.val);
  return ranked[0]?.label ?? 'ready to roll';
}

function formSummary(form: number[]): string {
  if (!form.length) return 'making a fresh debut';
  const wins = form.filter((p) => p === 1).length;
  if (wins >= 3) return `${wins} wins in the last ${form.length} starts`;
  if (wins >= 1) return `${wins} win in the last ${form.length} starts`;
  const podiums = form.filter((p) => p <= 3).length;
  if (podiums >= 2) return `${podiums} podiums in the last ${form.length}`;
  return `best recent finish P${Math.min(...form)}`;
}

function caption(
  text: string,
  style: ShowCaption['style'],
  displayMs: number,
  now: Date,
): ShowCaption {
  return {
    text,
    style,
    until: new Date(now.getTime() + displayMs).toISOString(),
  };
}

function audioCue(
  text: string,
  now: Date,
  voice: ShowAudioCue['voice'] = 'pbp',
): ShowAudioCue {
  return {
    text,
    playAt: now.toISOString(),
    durationMs: Math.min(12000, Math.max(2500, text.length * 58)),
    voice,
  };
}

export function buildDeskLines(
  trackName: string,
  standings: MarbleStanding[],
  hotMarble: MarbleStanding | null,
  poolRwf: number,
  countdown: string,
): string[] {
  const leader = standings[0];
  const lines = [
    `Welcome to ${trackName}. Next sprint in ${countdown}. Pool stands at ${poolRwf.toLocaleString()} RWF.`,
  ];
  if (leader) {
    lines.push(
      `Championship leader ${leader.displayName} on ${leader.seasonPoints} points with ${leader.wins} wins.`,
    );
  }
  if (hotMarble && hotMarble.marbleId !== leader?.marbleId) {
    lines.push(
      `Form watch: ${hotMarble.displayName} — ${formSummary(hotMarble.form)}.`,
    );
  }
  if (standings.length >= 3) {
    const third = standings[2];
    lines.push(`${third.displayName} sits third — ${formSummary(third.form)}.`);
  }
  lines.push('Place your bets — provably fair, every race verified.');
  return lines;
}

export interface CommentatorInput {
  segment: ShowSegment;
  raceId: string;
  trackName: string;
  poolRwf: number;
  startsInMs: number;
  marbles: Marble[];
  gridMarbleIndex: number;
  progress: number;
  leaderName?: string;
  battleNames?: [string, string];
  winnerName?: string;
  results?: RaceResult[];
  now: Date;
  topStandings?: MarbleStanding[];
  hotMarble?: MarbleStanding | null;
  deskLineIndex?: number;
  tier?: 1 | 2 | 3;
}

export function buildCommentator(input: CommentatorInput): {
  caption?: ShowCaption;
  ticker: string;
  audioCue?: ShowAudioCue;
  deskLines?: string[];
  tier: 1 | 2 | 3;
} {
  const tier = input.tier ?? 2;
  const {
    segment,
    raceId,
    trackName,
    poolRwf,
    startsInMs,
    marbles,
    gridMarbleIndex,
    progress,
    leaderName,
    battleNames,
    winnerName,
    now,
    topStandings = [],
    hotMarble,
    deskLineIndex = 0,
  } = input;

  const shortId = raceId.replace('mc_', '#');
  const pool = `${poolRwf.toLocaleString()} RWF`;
  const countdown = formatCountdown(startsInMs);
  const leader = topStandings[0];

  const ticker = leader
    ? `${trackName} · ${leader.displayName} leads table · Pool ${pool} · ${countdown}`
    : `${trackName} · Pool ${pool} · Next start ${countdown} · ${shortId}`;

  const withVoice = (
    cap: ShowCaption | undefined,
    voiceText: string,
    voice: ShowAudioCue['voice'] = 'pbp',
  ) => ({
    caption: cap,
    ticker,
    audioCue: tier >= 2 && voiceText ? audioCue(voiceText, now, voice) : undefined,
    tier,
  });

  switch (segment) {
    case 'DESK': {
      const deskLines = buildDeskLines(
        trackName,
        topStandings,
        hotMarble ?? null,
        poolRwf,
        countdown,
      );
      const line = deskLines[deskLineIndex % deskLines.length];
      const cap = caption(line, 'normal', 8000, now);
      return { ...withVoice(cap, line), deskLines, tier };
    }

    case 'GRID': {
      const marble = marbles[gridMarbleIndex % Math.max(1, marbles.length)];
      if (!marble) return { ticker, tier };
      const standing = topStandings.find((s) => s.marbleId === marble.id);
      const formLine = standing ? formSummary(standing.form) : statCallout(marble);
      const text = tier >= 2
        ? `On the grid: ${marble.displayName}. ${formLine}, and ${statCallout(marble)}.`
        : `#${(gridMarbleIndex % marbles.length) + 1} ${marble.displayName} — ${statCallout(marble)}.`;
      const cap = caption(text, 'normal', 3500, now);
      return withVoice(cap, text);
    }

    case 'LOCKED': {
      const text = 'The window is shut. Bets are locked — here we go.';
      return withVoice(caption(text, 'hype', 4500, now), text);
    }

    case 'COUNTDOWN': {
      const text = 'Stand by. Lights out imminent!';
      return withVoice(caption(text, 'hype', 3000, now), text);
    }

    case 'RACING': {
      if (progress >= 0.99 && winnerName) {
        const text = `${winnerName} wins! What a finish at ${trackName}!`;
        return withVoice(caption(text, 'winner', 5500, now), text);
      }
      if (progress >= 0.85) {
        const text = leaderName
          ? `Final stretch! ${leaderName} leads — who's got the charge?`
          : 'Final stretch — here comes the charge!';
        return withVoice(caption(text, 'hype', 4200, now), text);
      }
      if (battleNames) {
        const text = `Wheel to wheel! ${battleNames[0]} and ${battleNames[1]} trading paint!`;
        return withVoice(caption(text, 'hype', 3800, now), text);
      }
      if (progress < 0.08) {
        const text = "And they're off!";
        return withVoice(caption(text, 'hype', 3500, now), text);
      }
      if (leaderName) {
        const text = `New leader — ${leaderName}!`;
        return withVoice(caption(text, 'normal', 3200, now), text, 'analyst');
      }
      return { ticker: `LIVE · ${shortId} · ${Math.round(progress * 100)}%`, tier };
    }

    case 'PODIUM': {
      const text = winnerName
        ? `${winnerName} takes the podium. Payouts are settling now.`
        : 'Race complete. Settling payouts.';
      return withVoice(caption(text, 'winner', 6500, now), text);
    }

    case 'VENUE':
    default: {
      const text = `Next sprint in ${countdown}. Stay with us on ${trackName}.`;
      return withVoice(caption(text, 'normal', 5500, now), text);
    }
  }
}
