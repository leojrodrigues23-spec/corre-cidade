// Lógica pura do envio de push (sem APIs do Deno) — testada no Jest em src/lib/__tests__/push.test.ts

export type PendingPush = {
  notification_id: string;
  token: string;
  title: string;
  body: string;
  url: string | null;
  kind: string;
  badge: number;
};

export type ExpoMessage = {
  to: string;
  title: string;
  body: string;
  data: { url: string | null; notificationId: string; kind: string };
  sound: 'default';
  badge: number;
  channelId: string;
  priority: 'high';
};

export type ExpoTicket = { status: 'ok'; id: string } | { status: 'error'; message: string; details?: { error?: string } };

export const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

/** Só aceita tokens do Expo Push. */
export const isExpoToken = (t: string) => /^Expo(nent)?PushToken\[[^\]]+\]$/.test(t);

export function buildMessages(rows: PendingPush[]): ExpoMessage[] {
  return rows
    .filter((r) => isExpoToken(r.token))
    .map((r) => ({
      to: r.token,
      title: r.title,
      body: r.body,
      data: { url: r.url, notificationId: r.notification_id, kind: r.kind },
      sound: 'default',
      badge: r.badge,
      channelId: r.kind === 'chat' ? 'chat' : 'ensaios',
      priority: 'high',
    }));
}

export function chunk<T>(list: T[], size = 100): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

/**
 * Cruza mensagens e tickets (mesma ordem) e decide:
 *  - notificação "sent" se ao menos um aparelho recebeu;
 *  - "failed" se todos falharam;
 *  - tokens com DeviceNotRegistered devem ser apagados.
 */
export function summarize(messages: ExpoMessage[], tickets: ExpoTicket[]) {
  const ok = new Set<string>();
  const errors = new Map<string, string>();
  const deadTokens: string[] = [];
  messages.forEach((m, i) => {
    const t = tickets[i];
    const id = m.data.notificationId;
    if (t?.status === 'ok') ok.add(id);
    else {
      const err = t?.details?.error ?? (t ? t.message : 'sem resposta');
      if (err === 'DeviceNotRegistered') deadTokens.push(m.to);
      errors.set(id, err);
    }
  });
  const sent = [...ok];
  const failed = [...errors].filter(([id]) => !ok.has(id)).map(([id, error]) => ({ id, error }));
  return { sent, failed, deadTokens: [...new Set(deadTokens)] };
}
