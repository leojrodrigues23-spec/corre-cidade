/* eslint-disable import/first, @typescript-eslint/no-require-imports -- jest.mock precisa vir antes dos imports */
/**
 * Teste de ponta a ponta do backend Supabase (Auth + PostgREST + RLS).
 * Roda contra um Supabase local:  E2E_SUPABASE_URL=http://127.0.0.1:54321 E2E_SUPABASE_ANON_KEY=… npm run test:e2e
 * (Storage e Realtime não são cobertos aqui.)
 */
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('@/lib/env', () => ({
  SUPABASE_URL: process.env.E2E_SUPABASE_URL,
  SUPABASE_ANON_KEY: process.env.E2E_SUPABASE_ANON_KEY,
  EAS_PROJECT_ID: '',
  USE_SUPABASE: true,
}));

import { supabaseBackend as api } from '@/api/supabaseBackend';
import { toFriendlyError } from '@/lib/errors';
import { requireSupabase } from '@/lib/supabase';
import { useAuth } from '@/store/auth';

const MINISTRY = '10000000-0000-4000-8000-000000000001';
const DOMINGO = '30000000-0000-4000-8000-000000000001';

async function login(email: string, password = 'louvor123') {
  const sb = requireSupabase();
  await sb.auth.signOut().catch(() => {});
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  useAuth.setState({ status: 'signed_in', userId: data.user!.id, email });
  return data.user!.id;
}

const describeE2E = process.env.E2E_SUPABASE_URL ? describe : describe.skip;

describeE2E('supabaseBackend (e2e)', () => {
  jest.setTimeout(30_000);

  it('senha errada vira mensagem em português', async () => {
    const { error } = await requireSupabase().auth.signInWithPassword({ email: 'marcos@louvorhub.test', password: 'errada' });
    expect(toFriendlyError(error).message).toBe('E-mail ou senha incorretos.');
  });

  it('líder: sessão, ensaios, setlist, escala, músicas e chat', async () => {
    const marcos = await login('marcos@louvorhub.test');
    const s = (await api.getSession())!;
    expect(s.profile.fullName).toBe('Marcos Silva');
    expect(s.ministry.church).toBe('IB Nova Vida');
    expect(s.role).toBe('leader');
    expect(s.instruments).toEqual(['Violão', 'Vocal']);

    const rehearsals = await api.listRehearsals(MINISTRY);
    expect(rehearsals.map((r) => r.title)).toEqual(['Ensaio · Culto de Domingo', 'Ensaio Geral', 'Culto de Santa Ceia', 'Cantata de Natal']);
    const domingo = rehearsals[0];
    expect(domingo.church).toBe('IB Nova Vida');
    expect(domingo.confirmed.map((p) => p.fullName).sort()).toEqual(['Ana Beatriz', 'Lucas Mendes', 'Rafael Costa', 'Thiago Alves']);
    expect(domingo.songCount).toBe(6);
    expect(rehearsals[1].myStatus).toBe('confirmed');
    expect(rehearsals[2].myStatus).toBe('pending');

    const setlist = await api.listSetlist(DOMINGO);
    expect(setlist.map((i) => i.song.title)).toEqual(['Bondade de Deus', 'Ousado Amor', 'Graça que Alcança', 'Lugar Secreto', "Aquieta Minh'alma", 'Me Atraiu']);
    await api.reorderSetlist(DOMINGO, [...setlist].reverse().map((i) => i.id));
    expect((await api.listSetlist(DOMINGO))[0].song.title).toBe('Me Atraiu');
    await api.updateSetlistItem(setlist[2].id, { key: 'A' });
    expect((await api.getSong(setlist[2].songId)).key).toBe('G'); // cifra original intacta

    await api.addToSetlist(DOMINGO, '20000000-0000-4000-8000-000000000004', 'C', 'Encerramento');
    await expect(api.addToSetlist(DOMINGO, '20000000-0000-4000-8000-000000000004', 'C')).rejects.toThrow('Essa música já está no setlist.');

    const roster = await api.listRoster(DOMINGO);
    expect(roster.map((r) => r.role)).toEqual(['vocal_principal', 'back_vocal', 'guitarra', 'violao', 'baixo', 'teclado', 'bateria']);
    expect(roster.find((r) => r.role === 'violao')!.member).toBeNull();
    const slot = (await api.listRoster(DOMINGO)).find((r) => r.role === 'violao')!;
    await api.assignSlot(slot.id, { kind: 'member', id: marcos });
    const violao = (await api.listRoster(DOMINGO)).find((r) => r.role === 'violao')!;
    expect(violao.member?.fullName).toBe('Marcos Silva');
    expect(violao.status).toBe('pending');
    await api.setRoleStatus(violao.id, 'confirmed');

    const songs = await api.listSongs(MINISTRY);
    expect(songs).toHaveLength(11);
    const created = await api.saveSong(null, MINISTRY, {
      title: 'Música Teste', artist: 'Equipe', key: 'D', originalKey: 'D', bpm: 80, capo: null,
      category: 'Celebração', youtubeUrl: null, durationSec: null, chordpro: '{key: D}\n[D]Teste',
    });
    expect(created.id).toBeTruthy();

    const before = await api.unreadCount(MINISTRY);
    expect(before).toBe(3);
    const msgs = await api.listMessages(DOMINGO);
    expect(msgs).toHaveLength(5);
    expect(msgs[2].content).toContain('Graça que Alcança');
    expect(msgs[0].readBy).toContain(marcos);
    const sent = await api.sendMessage({ rehearsalId: DOMINGO, type: 'text', content: 'Teste e2e' });
    expect(sent.authorId).toBe(marcos);

    const geral = rehearsals[1].id;
    await api.markRead(geral, (await api.listMessages(geral)).map((m) => m.id));
    expect(await api.unreadCount(MINISTRY)).toBe(1);

    const novo = await api.createRehearsal(MINISTRY, {
      serviceType: 'Culto de Jovens',
      startsAt: new Date(Date.now() + 86_400_000).toISOString(),
      endsAt: new Date(Date.now() + 90_000_000).toISOString(),
      location: 'Sala de Louvor',
    });
    expect(novo.title).toBe('Ensaio · Culto de Jovens');
    expect(await api.listRoster(novo.id)).toHaveLength(7);
  });

  it('membro: confirma presença, mas não edita', async () => {
    await login('camila@louvorhub.test');
    const s = (await api.getSession())!;
    expect(s.role).toBe('member');
    const mine = (await api.listRoster(DOMINGO)).find((r) => r.role === 'back_vocal')!;
    await api.setRoleStatus(mine.id, 'confirmed');
    expect((await api.listRoster(DOMINGO)).find((r) => r.role === 'back_vocal')!.status).toBe('confirmed');

    const other = (await api.listRoster(DOMINGO)).find((r) => r.role === 'teclado')!;
    await expect(api.setRoleStatus(other.id, 'declined')).rejects.toThrow('Você não tem permissão para fazer isso.');
    await expect(
      api.createRehearsal(MINISTRY, { serviceType: 'X', startsAt: new Date().toISOString(), endsAt: new Date(Date.now() + 3_600_000).toISOString(), location: 'X' }),
    ).rejects.toThrow('Você não tem permissão para fazer isso.');
    await expect(api.reorderSetlist(DOMINGO, [])).rejects.toThrow('Apenas líderes reordenam o setlist.');
    await expect(api.setMemberRole(MINISTRY, s.profile.id, 'admin')).rejects.toThrow('Você não pode alterar o seu próprio papel.');
    await api.updateMyInstruments(MINISTRY, ['Vocal', 'Violão']);
    expect((await api.getSession())!.instruments).toEqual(['Vocal', 'Violão']);
    // notificações
    expect(await api.getNotificationSettings()).toEqual({ rehearsalNotifications: true, chatNotifications: true, reminderMinutes: 1440 });
    await api.updateNotificationSettings({ reminderMinutes: 180, chatNotifications: false });
    expect(await api.getNotificationSettings()).toMatchObject({ reminderMinutes: 180, chatNotifications: false });
    const list = await api.listNotifications();
    expect(list.some((n) => n.kind === 'chat' && n.body === 'Marcos Silva: Teste e2e')).toBe(true);
    expect(list.some((n) => n.kind === 'scheduled' && n.url?.endsWith('?aba=escala'))).toBe(true);
    await api.markNotificationsRead();
    expect((await api.listNotifications()).every((n) => n.readAt)).toBe(true);
    await api.savePushToken('ExponentPushToken[camila]', 'ios');
    await api.savePushToken('ExponentPushToken[camila]', 'ios'); // idempotente
    await api.removePushToken('ExponentPushToken[camila]');
  });

  it('novo usuário: sem ministério → cria um e vira admin; outro entra com o código', async () => {
    const sb = requireSupabase();
    const email = `novo${Date.now()}@louvorhub.test`;
    const { data, error } = await sb.auth.signUp({ email, password: 'senha123', options: { data: { full_name: 'Joana Teste' } } });
    expect(error).toBeNull();
    useAuth.setState({ status: 'signed_in', userId: data.user!.id, email });
    expect(await api.getSession()).toBeNull();
    const m = await api.createMinistry('Igreja Esperança', 'Esperança');
    expect(m.inviteCode).toMatch(/^ESPERANC-[0-9A-F]{3}$/);
    const s = (await api.getSession())!;
    expect(s.role).toBe('admin');
    expect(s.profile.fullName).toBe('Joana Teste');

    await login('lucas@louvorhub.test');
    await expect(api.joinMinistry('NAO-EXISTE')).rejects.toThrow('Código de convite inválido ou expirado.');
    const joined = await api.joinMinistry(m.inviteCode.toLowerCase());
    expect(joined.church).toBe('Igreja Esperança');
    const lucas = (await api.getSession())!;
    expect(lucas.ministries).toHaveLength(2);
    expect(lucas.ministry.id).toBe(m.id); // o ministério recém-entrado vira o ativo
    expect(await api.listSongs(m.id)).toEqual([]);
  });
});
