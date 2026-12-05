import { buildMessages, chunk, isExpoToken, summarize, type PendingPush } from '../../../supabase/functions/_shared/push';

const row = (id: string, token: string, kind = 'chat'): PendingPush => ({
  notification_id: id,
  token,
  title: 'Chat · Culto de Domingo',
  body: 'Ana Beatriz: Chego às 19h!',
  url: '/ensaio/r1/chat',
  kind,
  badge: 2,
});

describe('push', () => {
  it('reconhece tokens do Expo', () => {
    expect(isExpoToken('ExponentPushToken[abc]')).toBe(true);
    expect(isExpoToken('ExpoPushToken[abc]')).toBe(true);
    expect(isExpoToken('fcm-token-cru')).toBe(false);
  });

  it('monta mensagens com rota, badge e canal', () => {
    const [m] = buildMessages([row('n1', 'ExponentPushToken[a]'), row('n2', 'invalido')]);
    expect(m).toMatchObject({ to: 'ExponentPushToken[a]', data: { url: '/ensaio/r1/chat', notificationId: 'n1' }, badge: 2, channelId: 'chat' });
    expect(buildMessages([row('n3', 'ExponentPushToken[b]', 'reminder')])[0].channelId).toBe('ensaios');
  });

  it('divide em lotes de 100', () => {
    expect(chunk(Array.from({ length: 250 }, (_, i) => i)).map((c) => c.length)).toEqual([100, 100, 50]);
  });

  it('resume tickets: enviada se um aparelho recebeu; apaga token morto', () => {
    const msgs = buildMessages([row('n1', 'ExponentPushToken[a]'), row('n1', 'ExponentPushToken[b]'), row('n2', 'ExponentPushToken[c]')]);
    const r = summarize(msgs, [
      { status: 'ok', id: 't1' },
      { status: 'error', message: 'x', details: { error: 'DeviceNotRegistered' } },
      { status: 'error', message: 'Rate exceeded' },
    ]);
    expect(r.sent).toEqual(['n1']);
    expect(r.failed).toEqual([{ id: 'n2', error: 'Rate exceeded' }]);
    expect(r.deadTokens).toEqual(['ExponentPushToken[b]']);
  });
});
