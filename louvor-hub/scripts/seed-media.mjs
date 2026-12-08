// Envia os áudios e a foto de exemplo do chat para o bucket "chat-media".
// Uso: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run seed:media
// A service_role key é secreta: use só no seu computador, nunca no app.
import { readFile } from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL ?? process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });
const REHEARSAL = '30000000-0000-4000-8000-000000000001';
const files = [
  ['supabase/seed-media/palco.png', `${REHEARSAL}/seed-palco.png`, 'image/png'],
  ['supabase/seed-media/audio-ana.m4a', `${REHEARSAL}/seed-audio-ana.m4a`, 'audio/mp4'],
  ['supabase/seed-media/audio-marcos.m4a', `${REHEARSAL}/seed-audio-marcos.m4a`, 'audio/mp4'],
];
for (const [local, path, contentType] of files) {
  const body = await readFile(local);
  const { error } = await supabase.storage.from('chat-media').upload(path, body, { contentType, upsert: true });
  console.log(error ? `✗ ${path}: ${error.message}` : `✓ ${path}`);
}
