'use client';

import { useEffect, useRef } from 'react';
import type { CommentatorCharacter, ShowAudioCue } from '@marble-circuit/shared-types';
import { computeServerOffsetMs } from '@/lib/race-sync';

interface BroadcastVoiceProps {
  cue?: ShowAudioCue;
  secondaryCue?: ShowAudioCue;
  serverNow?: string;
  enabled?: boolean;
}

function speakCue(cue: ShowAudioCue, offsetMs: number, spoken: Set<string>) {
  if (spoken.has(cue.playAt)) return;
  const playAtMs = Date.parse(cue.playAt);
  const delay = Math.max(0, playAtMs - (Date.now() + offsetMs));

  window.setTimeout(() => {
    spoken.add(cue.playAt);
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(cue.text);
    const character: CommentatorCharacter | undefined = cue.character;
    if (character === 'circuit_control') {
      utter.rate = 0.88;
      utter.pitch = 0.75;
    } else if (character === 'jean_pierre' || cue.voice === 'analyst') {
      utter.rate = 0.92;
      utter.pitch = 0.85;
    } else if (character === 'amara') {
      utter.rate = 1.18;
      utter.pitch = 1.12;
    } else {
      utter.rate = 1.08;
      utter.pitch = 1.05;
    }
    utter.volume = 0.85;
    window.speechSynthesis.speak(utter);
  }, delay);
}

export function BroadcastVoice({
  cue,
  secondaryCue,
  serverNow,
  enabled = true,
}: BroadcastVoiceProps) {
  const spokenRef = useRef(new Set<string>());
  const offsetRef = useRef(0);

  useEffect(() => {
    if (serverNow) {
      offsetRef.current = computeServerOffsetMs(serverNow);
    }
  }, [serverNow]);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    if (cue) speakCue(cue, offsetRef.current, spokenRef.current);
    if (secondaryCue) speakCue(secondaryCue, offsetRef.current, spokenRef.current);
  }, [cue, secondaryCue, enabled]);

  return null;
}
