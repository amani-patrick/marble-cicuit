import type {
  CommentatorCharacter,
  MarbleStanding,
  ShowAudioCue,
  ShowCaption,
} from '@marble-circuit/shared-types';
import type { CommentatorInput } from './commentator';

export interface CommentatorResult {
  caption?: ShowCaption;
  ticker: string;
  audioCue?: ShowAudioCue;
  deskLines?: string[];
  tier: 1 | 2 | 3;
}

function shiftCue(
  cue: ShowAudioCue | undefined,
  character: CommentatorCharacter,
  offsetMs: number,
): ShowAudioCue | undefined {
  if (!cue) return undefined;
  return {
    ...cue,
    character,
    playAt: new Date(Date.parse(cue.playAt) + offsetMs).toISOString(),
  };
}

export function enhanceTier3(
  base: CommentatorResult,
  input: CommentatorInput,
  raceOrdinal: number,
): CommentatorResult & { speaker: CommentatorCharacter; secondaryAudioCue?: ShowAudioCue } {
  const segment = input.segment;
  let speaker: CommentatorCharacter = 'amara';

  if (segment === 'COUNTDOWN') {
    speaker = 'circuit_control';
  } else if (segment === 'DESK' && raceOrdinal % 3 === 0) {
    speaker = 'jean_pierre';
  } else if (segment === 'RACING' && input.progress >= 0.85) {
    speaker = 'jean_pierre';
  }

  const prefix =
    speaker === 'circuit_control'
      ? 'Circuit Control: '
      : speaker === 'jean_pierre'
        ? 'Jean-Pierre: '
        : 'Amara: ';

  const caption: ShowCaption | undefined = base.caption
    ? {
        ...base.caption,
        text:
          speaker === 'circuit_control'
            ? base.caption.text.toUpperCase()
            : `${prefix}${base.caption.text}`,
      }
    : undefined;

  const audioCue: ShowAudioCue | undefined = base.audioCue
    ? {
        ...base.audioCue,
        character: speaker,
        voice: speaker === 'circuit_control' ? 'pa' : speaker === 'jean_pierre' ? 'analyst' : 'pbp',
        text: base.audioCue.text,
      }
    : undefined;

  let secondaryAudioCue: ShowAudioCue | undefined;
  if (segment === 'DESK' && raceOrdinal % 3 === 0 && input.topStandings?.[0]) {
    const leader = input.topStandings[0] as MarbleStanding;
    secondaryAudioCue = {
      text: `From the desk — ${leader.displayName} leads the championship on ${leader.seasonPoints} points. That's the story today.`,
      playAt: new Date(input.now.getTime() + 4500).toISOString(),
      durationMs: 7000,
      voice: 'analyst',
      character: 'jean_pierre',
    };
  }

  if (segment === 'PODIUM' && input.winnerName) {
    secondaryAudioCue = shiftCue(
      {
        text: `Historic form for ${input.winnerName} — we'll see if it holds next sprint.`,
        playAt: input.now.toISOString(),
        durationMs: 5000,
        voice: 'analyst',
      },
      'jean_pierre',
      6000,
    );
  }

  return {
    ...base,
    tier: 3,
    caption,
    audioCue,
    secondaryAudioCue,
    speaker,
  };
}

export function characterLabel(character: CommentatorCharacter): string {
  switch (character) {
    case 'amara':
      return 'Amara · Play-by-play';
    case 'jean_pierre':
      return 'Jean-Pierre · Analyst';
    case 'circuit_control':
      return 'Circuit Control';
    default:
      return 'Broadcast';
  }
}
