'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import type { ChatMessage } from '@marble-circuit/shared-types';
import { ServerEvents, WS_NAMESPACE } from '@marble-circuit/shared-events';
import { getChatHistory, sendChatMessage, USER_ID } from '@/lib/api';
import styles from './RaceChat.module.css';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3103';

interface RaceChatProps {
  raceId: string;
  enabled: boolean;
}

export function RaceChat({ raceId, enabled }: RaceChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getChatHistory(raceId)
      .then((data) => setMessages(data.messages))
      .catch(() => undefined);
  }, [raceId]);

  useEffect(() => {
    const socket = io(`${WS_URL}/${WS_NAMESPACE}`, {
      transports: ['websocket', 'polling'],
      auth: { userId: USER_ID },
    });

    socket.on(ServerEvents.CHAT_MESSAGE, (msg: ChatMessage) => {
      if (msg.raceId !== raceId) return;
      setMessages((prev) => [...prev.slice(-49), msg]);
    });

    return () => {
      socket.disconnect();
    };
  }, [raceId]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!enabled || !draft.trim()) return;
    setError(null);
    const text = draft.trim();
    setDraft('');

    try {
      await sendChatMessage(raceId, text);
    } catch (err) {
      setDraft(text);
      setError(err instanceof Error ? err.message : 'Could not send message');
    }
  }

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <span className={styles.title}>Race chat</span>
        <span className={enabled ? styles.open : styles.closed}>
          {enabled ? 'Betting open' : 'Closed'}
        </span>
      </div>
      <div ref={listRef} className={styles.messages}>
        {messages.length === 0 && (
          <p className={styles.empty}>Cheer your pick — chat opens with betting.</p>
        )}
        {messages.map((msg) => (
          <p key={msg.id} className={styles.line}>
            <span className={styles.user}>{msg.displayName}</span>
            <span>{msg.message}</span>
          </p>
        ))}
      </div>
      <form className={styles.form} onSubmit={handleSubmit}>
        <input
          className={styles.input}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={enabled ? 'Say something…' : 'Chat closed'}
          disabled={!enabled}
          maxLength={200}
        />
        <button type="submit" className={styles.send} disabled={!enabled || !draft.trim()}>
          Send
        </button>
      </form>
      {error && <p className={styles.error}>{error}</p>}
    </div>
  );
}
