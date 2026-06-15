import type {
  CommentatorCharacter,
  JackpotState,
  ShowAudioCue,
  ShowCaption,
  ThemeNight,
} from '@marble-circuit/shared-types';
import type { CommentatorInput } from './commentator';
import type { CommentatorResult } from './commentator-tier3';

export interface GenZContext extends CommentatorInput {
  trackId?: string;
  themeNight?: ThemeNight;
  jackpot?: JackpotState;
  raceOrdinal?: number;
}

function pick<T>(items: T[], seed: number): T {
  return items[Math.abs(seed) % items.length];
}

function seedFrom(input: GenZContext, extra = 0): number {
  const p = Math.floor(input.progress * 20);
  return (
    (input.deskLineIndex ?? 0) +
    input.gridMarbleIndex * 7 +
    (input.raceOrdinal ?? 0) * 13 +
    p * 11 +
    extra +
    input.segment.length
  );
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

function genzCue(text: string, now: Date, offsetMs = 0): ShowAudioCue {
  return {
    text,
    playAt: new Date(now.getTime() + offsetMs).toISOString(),
    durationMs: Math.min(9000, Math.max(2200, text.length * 52)),
    voice: 'pbp',
    character: 'amara',
  };
}

function isUpset(input: GenZContext): boolean {
  if (!input.winnerName || !input.results?.length) return false;
  const winnerId = input.results[0]?.marbleId;
  const fav = input.topStandings?.slice(0, 3).some((s) => s.marbleId === winnerId);
  const hotPick = input.hotMarble?.marbleId === winnerId;
  return !fav && !hotPick;
}

function genzPrimaryLine(input: GenZContext): { text: string; style: ShowCaption['style'] } | null {
  const {
    segment,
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
    themeNight,
    jackpot,
  } = input;

  const pool = `${poolRwf.toLocaleString()} RWF`;
  const countdown = `${Math.max(0, Math.ceil(startsInMs / 1000))}s`;
  const seed = seedFrom(input);

  switch (segment) {
    case 'DESK': {
      const themeBit =
        themeNight && themeNight.id !== 'standard' ? ` It's ${themeNight.label} — ` : ' ';
      const jackpotBit =
        jackpot && jackpot.poolRwf > 50_000
          ? ` Jackpot sitting at ${jackpot.poolRwf.toLocaleString()} RWF and chat is unhinged.`
          : '';
      return {
        text: pick(
          [
            `Chat we're so back.${themeBit}Next sprint on ${trackName} in ${countdown}. Pool ${pool}.${jackpotBit}`,
            `No cap this ${trackName} grid looks illegal. ${countdown} to lights out — pool ${pool}.`,
            `Main character energy loading on ${trackName}. ${countdown} left, pool ${pool}. Don't miss it.`,
            `Timeline check: ${trackName}, ${countdown}, pool ${pool}.${jackpotBit} Place your bets bestie.`,
          ],
          seed,
        ),
        style: 'meme',
      };
    }

    case 'GRID': {
      const marble = marbles[gridMarbleIndex % Math.max(1, marbles.length)];
      if (!marble) return null;
      const standing = topStandings.find((s) => s.marbleId === marble.id);
      const hot = hotMarble?.marbleId === marble.id;
      return {
        text: pick(
          [
            `${marble.displayName}? Built different.${hot ? " Chat's favorite." : ''} Watch this one.`,
            `Grid walk: ${marble.displayName}. ${standing ? `${standing.seasonPoints} pts on the board` : 'New vibe, who dis'}.`,
            `${marble.displayName} giving main character — if they flop that's content too.`,
          ],
          seed + gridMarbleIndex,
        ),
        style: 'meme',
      };
    }

    case 'LOCKED':
      return {
        text: pick(
          [
            "Bets locked bestie. If you didn't get in — that's on you.",
            'Window shut. No more slips. We ride with what we got.',
            'Locked in. Chat either cooked or got cooked. Find out soon.',
          ],
          seed,
        ),
        style: 'hype',
      };

    case 'COUNTDOWN':
      return {
        text: pick(
          [
            'STAND BY — lights out in literally seconds, do not blink.',
            'Three… two… … chat hold my headset.',
            "Countdown live. Someone's about to become a meme.",
          ],
          seed,
        ),
        style: 'hype',
      };

    case 'RACING': {
      if (progress >= 0.99 && winnerName) {
        if (isUpset(input)) {
          return {
            text: `${winnerName} JUST ATE THAT — upset of the night, verify if you don't believe us.`,
            style: 'meme',
          };
        }
        return {
          text: pick(
            [
              `${winnerName} WINS — clip it for the group chat!`,
              `${winnerName} said watch me and DELIVERED.`,
              `That's the W for ${winnerName} — chat is screaming.`,
            ],
            seed,
          ),
          style: 'winner',
        };
      }
      if (progress >= 0.85 && leaderName) {
        return {
          text: pick(
            [
              `${leaderName} is COOKING — final stretch and I'm not okay.`,
              `Final lap! ${leaderName} has main character energy right now.`,
              `${leaderName} at the front — chat do we jinx it or hype it?`,
            ],
            seed,
          ),
          style: 'hype',
        };
      }
      if (battleNames) {
        return {
          text: pick(
            [
              `${battleNames[0]} and ${battleNames[1]} are beefing on track — I'm screaming.`,
              `Wheel to wheel: ${battleNames[0]} vs ${battleNames[1]}. This is cinema.`,
              `${battleNames[0]} and ${battleNames[1]} said let's throw hands (marble edition).`,
            ],
            seed,
          ),
          style: 'hype',
        };
      }
      if (progress < 0.08) {
        return {
          text: pick(
            [
              "AND THEY'RE OFF — the grid said let's cause problems.",
              'Lights out! Chaos immediately. Love that for us.',
              "Green flag — someone's about to be the main character.",
            ],
            seed,
          ),
          style: 'hype',
        };
      }
      if (leaderName) {
        return {
          text: pick(
            [
              `${leaderName} said watch me — new leader, no cap.`,
              `Lead change! ${leaderName} is him/her/them right now.`,
              `${leaderName} took P1 — chat is it skill or vibes?`,
            ],
            seed + Math.floor(progress * 10),
          ),
          style: 'meme',
        };
      }
      return null;
    }

    case 'PODIUM':
      if (!winnerName) return null;
      return {
        text: pick(
          [
            `${winnerName} on the podium — screenshot or it didn't happen.`,
            `Podium for ${winnerName}. Payouts landing — chat check your balance.`,
            `${winnerName} takes the flowers. Next grid loading…`,
          ],
          seed,
        ),
        style: 'winner',
      };

    case 'VENUE':
      return {
        text: pick(
          [
            `Next sprint on ${trackName} in ${countdown}. Fan cam vote is open — pick your angle.`,
            `Breather on ${trackName}. ${countdown} to the next chaos session.`,
            `Venue cam while chat votes the next camera. ${countdown} to go.`,
          ],
          seed,
        ),
        style: 'normal',
      };

    default:
      return null;
  }
}

/** Gen-Z overlay for Amara — Jean-Pierre stays formal analyst. */
export function enhanceGenZ(
  base: CommentatorResult & { speaker?: CommentatorCharacter; secondaryAudioCue?: ShowAudioCue },
  input: GenZContext,
): CommentatorResult & { speaker: CommentatorCharacter; secondaryAudioCue?: ShowAudioCue } {
  const speaker: CommentatorCharacter = base.speaker ?? 'amara';

  if (speaker === 'circuit_control') {
    return { ...base, speaker };
  }

  const genz = genzPrimaryLine(input);
  if (!genz) {
    return { ...base, speaker };
  }

  const cap = caption(
    speaker === 'jean_pierre' && base.caption ? base.caption.text : genz.text,
    speaker === 'jean_pierre' ? base.caption?.style ?? 'normal' : genz.style,
    speaker === 'jean_pierre' ? 8000 : genz.style === 'hype' ? 4000 : 5000,
    input.now,
  );

  let audioCue = base.audioCue;
  if (speaker === 'amara') {
    audioCue = genzCue(genz.text, input.now);
  }

  let secondaryAudioCue = base.secondaryAudioCue;
  if (speaker === 'amara' && input.segment === 'RACING' && input.progress >= 0.5 && input.progress < 0.84) {
    const mid = pick(
      [
        'Chat the vibes on this track are immaculate.',
        "I'm telling you this race is giving highlight reel.",
        "If you're not watching you're fake fanning.",
      ],
      seedFrom(input, 99),
    );
    secondaryAudioCue = genzCue(mid, input.now, 5200);
  }

  return {
    ...base,
    caption: cap,
    audioCue,
    secondaryAudioCue,
    speaker,
  };
}
