// Edge Function: envia as notificações pendentes via Expo Push.
// Chamada pelo pg_cron (supabase/cron.sql) com Authorization: Bearer <CRON_SECRET>.
// Deploy: npx supabase functions deploy send-push --no-verify-jwt
import { createClient } from 'jsr:@supabase/supabase-js@2';

import { buildMessages, chunk, EXPO_PUSH_URL, type ExpoTicket, type PendingPush, summarize } from '../_shared/push.ts';

Deno.serve(async (req) => {
  const secret = Deno.env.get('CRON_SECRET');
  if (!secret || req.headers.get('Authorization') !== `Bearer ${secret}`) {
    return new Response('Não autorizado', { status: 401 });
  }

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });

  await supabase.rpc('skip_pushes_without_token');
  const { data: rows, error } = await supabase.rpc('pending_pushes', { p_limit: 500 });
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const messages = buildMessages((rows ?? []) as PendingPush[]);
  const tickets: ExpoTicket[] = [];
  const accessToken = Deno.env.get('EXPO_ACCESS_TOKEN');
  for (const batch of chunk(messages, 100)) {
    try {
      const res = await fetch(Deno.env.get('EXPO_PUSH_URL') ?? EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify(batch),
      });
      const json = await res.json();
      const data: ExpoTicket[] = Array.isArray(json.data) ? json.data : batch.map(() => ({ status: 'error', message: JSON.stringify(json.errors ?? json) }));
      tickets.push(...data);
    } catch (e) {
      tickets.push(...batch.map(() => ({ status: 'error' as const, message: String(e) })));
    }
  }

  const { sent, failed, deadTokens } = summarize(messages, tickets);
  const now = new Date().toISOString();
  if (sent.length) await supabase.from('notifications').update({ push_status: 'sent', pushed_at: now }).in('id', sent);
  for (const f of failed) {
    await supabase.from('notifications').update({ push_status: 'failed', pushed_at: now, push_error: f.error.slice(0, 300) }).eq('id', f.id);
  }
  if (deadTokens.length) await supabase.from('push_tokens').delete().in('token', deadTokens);

  return Response.json({ sent: sent.length, failed: failed.length, removedTokens: deadTokens.length });
});
