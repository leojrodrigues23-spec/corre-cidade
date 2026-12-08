import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import type { Message } from '@/types/models';

import { api } from './client';
import { qk, useMessages } from './hooks';

/** Mensagens + eventos em tempo real (novas mensagens, leitura, digitando, online). */
export function useChat(rehearsalId: string, myId: string) {
  const qc = useQueryClient();
  const messages = useMessages(rehearsalId);
  const [online, setOnline] = useState<string[]>([myId]);
  const [typing, setTyping] = useState<string[]>([]);
  const typingTimeouts = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const timeouts = typingTimeouts.current;
    const unsubscribe = api.subscribeChat(rehearsalId, (e) => {
      if (e.type === 'message') {
        qc.setQueryData<Message[]>(qk.messages(rehearsalId), (prev = []) =>
          prev.some((m) => m.id === e.message.id) ? prev : [...prev, e.message],
        );
        if (e.message.authorId !== myId) {
          api.markRead(rehearsalId, [e.message.id]).catch(() => {});
          setTyping((ids) => ids.filter((id) => id !== e.message.authorId));
        }
      } else if (e.type === 'read') {
        qc.setQueryData<Message[]>(qk.messages(rehearsalId), (prev = []) =>
          prev.map((m) => (m.id === e.messageId && !m.readBy.includes(e.profileId) ? { ...m, readBy: [...m.readBy, e.profileId] } : m)),
        );
      } else if (e.type === 'typing') {
        if (e.profileId === myId) return;
        clearTimeout(timeouts.get(e.profileId));
        setTyping((ids) => (e.typing ? Array.from(new Set([...ids, e.profileId])) : ids.filter((id) => id !== e.profileId)));
        if (e.typing) timeouts.set(e.profileId, setTimeout(() => setTyping((ids) => ids.filter((id) => id !== e.profileId)), 6000));
      } else if (e.type === 'presence') {
        setOnline(e.online.includes(myId) ? e.online : [myId, ...e.online]);
      }
    });
    return () => {
      unsubscribe();
      timeouts.forEach(clearTimeout);
    };
  }, [rehearsalId, myId, qc]);

  // marca como lidas ao abrir
  const ids = (messages.data ?? []).filter((m) => m.authorId !== myId && !m.readBy.includes(myId)).map((m) => m.id);
  const idsKey = ids.join(',');
  useEffect(() => {
    if (!idsKey) return;
    api
      .markRead(rehearsalId, idsKey.split(','))
      .then(() => qc.invalidateQueries({ queryKey: ['unread'] }))
      .catch(() => {});
  }, [idsKey, rehearsalId, qc]);

  return { messages, online, typing };
}
