/**
 * Backend real: Supabase (Auth, Postgres com RLS, Storage e Realtime).
 * As regras de permissão ficam no banco (supabase/migrations); aqui só mapeamos dados.
 */
import type { RealtimeChannel } from '@supabase/supabase-js';

import { toFriendlyError, unwrap } from '@/lib/errors';
import { ROLE_ORDER } from '@/lib/roleOrder';
import { requireSupabase } from '@/lib/supabase';
import { useAuth } from '@/store/auth';
import { usePreferences } from '@/store/preferences';
import { guestProfile } from '@/types/models';
import type {
  SlotAssignee,
  FeatureSuggestion,
  PendingMember,
  MemberRole,
  Message,
  Ministry,
  Profile,
  Rehearsal,
  RehearsalRole,
  RehearsalSong,
  Song,
  SongCategory,
} from '@/types/models';

import type { Backend, ChatEvent, MemberWithProfile, NewMessage, RehearsalSummary, RosterItem, Session, SetlistItem } from './types';

type Row = Record<string, any>;

const CHAT_BUCKET = 'chat-media';
const SONG_AUDIO_BUCKET = 'song-audio';
const AVATAR_BUCKET = 'avatars';
const SIGNED_URL_TTL = 60 * 60 * 6;

const sb = () => requireSupabase();
const myId = () => {
  const id = useAuth.getState().userId;
  if (!id) throw new Error('Sua sessão expirou. Entre novamente.');
  return id;
};

// ---------------------------------------------------------------- mapeadores
const toProfile = (r: Row): Profile => ({
  id: r.id,
  fullName: r.full_name,
  displayName: r.display_name,
  avatarUrl: r.avatar_url,
  color: r.color,
  title: r.title,
});
const toPending = (r: Row): PendingMember => ({
  id: r.id,
  name: r.name,
  title: r.title ?? null,
  role: r.role,
  instruments: r.instruments ?? [],
  email: r.email ?? null,
  phone: r.phone ?? null,
  token: r.token,
  invitedAt: r.invited_at ?? null,
  createdAt: r.created_at,
});

const pendingRow = (p: Partial<{ name: string; title: string | null; role: MemberRole; instruments: string[]; email: string | null; phone: string | null }>) => {
  const row: Row = {};
  if (p.name !== undefined) row.name = p.name.trim();
  if (p.title !== undefined) row.title = p.title?.trim() || null;
  if (p.role !== undefined) row.role = p.role;
  if (p.instruments !== undefined) row.instruments = p.instruments;
  if (p.email !== undefined) row.email = p.email?.trim().toLowerCase() || null;
  if (p.phone !== undefined) row.phone = p.phone?.replace(/\D/g, '') || null;
  return row;
};

const toSuggestion = (r: Row): FeatureSuggestion => ({
  id: r.id,
  title: r.title,
  details: r.details,
  status: r.status,
  adminNote: r.admin_note,
  createdAt: r.created_at,
});

const toMinistry = (r: Row): Ministry => ({
  id: r.id,
  name: r.name,
  church: r.church,
  shortName: r.short_name,
  inviteCode: r.invite_code,
  joinRequiresApproval: !!r.join_requires_approval,
});
const toSong = (r: Row): Song => ({
  id: r.id,
  ministryId: r.ministry_id,
  title: r.title,
  artist: r.artist,
  originalKey: r.original_key,
  key: r.key,
  bpm: r.bpm,
  capo: r.capo,
  category: r.category as SongCategory,
  youtubeUrl: r.youtube_url,
  chartUrl: r.chart_url ?? null,
  audioPath: r.audio_path ?? null,
  audioOffsetMs: r.audio_offset_ms ?? 0,
  beatMap: r.beat_map ?? null,
  durationSec: r.duration_sec,
  chordpro: r.chordpro,
  timesPlayed: r.times_played,
  updatedAt: r.updated_at,
});
const toRehearsal = (r: Row): Rehearsal => ({
  id: r.id,
  ministryId: r.ministry_id,
  title: r.title,
  serviceType: r.service_type,
  startsAt: r.starts_at,
  endsAt: r.ends_at,
  location: r.location,
  church: r.ministry?.church ?? '',
});
const toSetlistItem = (r: Row): SetlistItem => ({
  id: r.id,
  rehearsalId: r.rehearsal_id,
  songId: r.song_id,
  position: r.position,
  key: r.key,
  tag: r.tag,
  song: toSong(r.song),
});
const toRole = (r: Row): RehearsalRole => ({
  id: r.id,
  rehearsalId: r.rehearsal_id,
  role: r.role,
  memberId: r.member_id,
  status: r.status,
  pendingMemberId: r.pending_member_id ?? null,
  guestName: r.guest_name ?? null,
  createdAt: r.created_at,
});
const slotRow = (who: SlotAssignee | undefined) =>
  who?.kind === 'member' ? { member_id: who.id, pending_member_id: null } : who?.kind === 'pending' ? { member_id: null, pending_member_id: who.id } : { member_id: null, pending_member_id: null };
const toMessage = (r: Row, mediaUrl: string | null): Message => ({
  id: r.id,
  rehearsalId: r.rehearsal_id,
  authorId: r.author_id,
  type: r.type,
  content: r.content,
  mediaUrl,
  durationSec: r.duration_sec,
  waveform: r.waveform,
  createdAt: r.created_at,
  readBy: (r.reads ?? []).map((x: Row) => x.profile_id),
});

/** Gera URLs assinadas para os caminhos do bucket privado do chat. */
async function signMedia(paths: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const unique = [...new Set(paths.filter((p) => p && !/^https?:|^file:|^blob:/.test(p)))];
  if (!unique.length) return map;
  const { data } = await sb().storage.from(CHAT_BUCKET).createSignedUrls(unique, SIGNED_URL_TTL);
  data?.forEach((d) => d.signedUrl && d.path && map.set(d.path, d.signedUrl));
  return map;
}

const extFrom = (uri: string, fallback: string) => {
  const m = /\.([a-z0-9]{2,5})(?:\?|#|$)/i.exec(uri);
  return (m?.[1] ?? fallback).toLowerCase();
};
const MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  aac: 'audio/aac',
  mp3: 'audio/mpeg',
  webm: 'audio/webm',
};
const uuid = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

/** Lê o arquivo local (file://, content:// ou blob: no navegador) e descobre o tipo real. */
async function readLocalFile(localUri: string, fallbackExt: string) {
  const res = await fetch(localUri);
  const body = await res.arrayBuffer();
  const header = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  const fromHeader = Object.entries(MIME).find(([, m]) => m === header)?.[0];
  const ext = header.startsWith('audio/webm') ? 'webm' : (fromHeader ?? extFrom(localUri, fallbackExt));
  return { body, ext, contentType: header || MIME[ext] || 'application/octet-stream' };
}

async function uploadFile(bucket: string, path: string, body: ArrayBuffer, contentType: string) {
  const { error } = await sb().storage.from(bucket).upload(path, body, { contentType, upsert: false });
  if (error) throw toFriendlyError(error, 'Não foi possível enviar o arquivo.');
}

// Canais Realtime abertos por ensaio (para "digitando…")
const channels = new Map<string, RealtimeChannel>();

export const supabaseBackend: Backend = {
  kind: 'supabase',

  // ------------------------------------------------------------ sessão / perfil
  async getSession(): Promise<Session | null> {
    const uid = useAuth.getState().userId;
    if (!uid) return null;
    const [profileRes, membersRes] = await Promise.all([
      sb().from('profiles').select('*').eq('id', uid).single(),
      sb().from('ministry_members').select('role, instruments, joined_at, ministry:ministries(*)').eq('profile_id', uid).order('joined_at'),
    ]);
    const profile = toProfile(unwrap(profileRes, 'Não foi possível carregar seu perfil.'));
    const memberships = unwrap(membersRes) as Row[];
    if (!memberships.length) return null; // precisa criar ou entrar num ministério
    const activeId = usePreferences.getState().activeMinistryId;
    const active = memberships.find((m) => m.ministry.id === activeId) ?? memberships[0];
    return {
      profile,
      ministry: toMinistry(active.ministry),
      role: active.role as MemberRole,
      instruments: active.instruments ?? [],
      ministries: memberships.map((m) => ({ ministry: toMinistry(m.ministry), role: m.role as MemberRole })),
    };
  },

  async listMembers(ministryId) {
    const rows = unwrap(await sb().from('ministry_members').select('*, profile:profiles(*)').eq('ministry_id', ministryId)) as Row[];
    return rows
      .map(
        (r): MemberWithProfile => ({
          ministryId: r.ministry_id,
          profileId: r.profile_id,
          role: r.role,
          instruments: r.instruments ?? [],
          profile: toProfile(r.profile),
        }),
      )
      .sort((a, b) => a.profile.fullName.localeCompare(b.profile.fullName, 'pt-BR'));
  },

  async updateProfile(patch) {
    const uid = myId();
    const row: Row = {};
    if (patch.fullName !== undefined) row.full_name = patch.fullName;
    if (patch.displayName !== undefined) row.display_name = patch.displayName;
    if (patch.title !== undefined) row.title = patch.title;
    if (patch.localAvatarUri) {
      const file = await readLocalFile(patch.localAvatarUri, 'jpg');
      const path = `${uid}/avatar-${Date.now()}.${file.ext}`;
      await uploadFile(AVATAR_BUCKET, path, file.body, file.contentType);
      row.avatar_url = sb().storage.from(AVATAR_BUCKET).getPublicUrl(path).data.publicUrl;
    }
    return toProfile(unwrap(await sb().from('profiles').update(row).eq('id', uid).select().single()));
  },

  async updateMyInstruments(ministryId, instruments) {
    unwrap(await sb().from('ministry_members').update({ instruments }).eq('ministry_id', ministryId).eq('profile_id', myId()));
  },

  async setMemberRole(ministryId, profileId, role) {
    unwrap(await sb().from('ministry_members').update({ role }).eq('ministry_id', ministryId).eq('profile_id', profileId));
  },

  async joinMinistry(code) {
    const r = unwrap(await sb().rpc('join_ministry', { p_code: code.trim() })) as Row;
    const result = { status: r.status, ministryId: r.ministry_id, church: r.church, name: r.name } as const;
    if (result.status === 'joined') usePreferences.getState().setActiveMinistry(result.ministryId);
    return result;
  },

  async myJoinRequests() {
    const rows = unwrap(await sb().rpc('my_join_requests')) as Row[];
    return rows.map((r) => ({ ministryId: r.ministry_id, church: r.church, name: r.name, createdAt: r.created_at }));
  },

  async cancelJoinRequest(ministryId) {
    unwrap(await sb().from('join_requests').delete().eq('ministry_id', ministryId).eq('profile_id', myId()));
  },

  async listJoinRequests(ministryId) {
    const rows = unwrap(await sb().rpc('list_join_requests', { p_ministry: ministryId })) as Row[];
    return rows.map((r) => ({ profileId: r.profile_id, fullName: r.full_name, avatarUrl: r.avatar_url, createdAt: r.created_at }));
  },

  async respondJoinRequest(ministryId, profileId, accept) {
    unwrap(await sb().rpc('respond_join_request', { p_ministry: ministryId, p_profile: profileId, p_accept: accept }));
  },

  async setJoinRequiresApproval(ministryId, value) {
    unwrap(await sb().from('ministries').update({ join_requires_approval: value }).eq('id', ministryId).select('id').single(),
      'Só administradores podem mudar essa opção.');
  },

  async rotateInviteCode(ministryId) {
    return unwrap(await sb().rpc('rotate_invite_code', { p_ministry: ministryId })) as string;
  },

  // ------------------------------------------------------------ integrantes cadastrados pelo nome
  async listPendingMembers(ministryId) {
    const rows = unwrap(await sb().from('pending_members').select('*').eq('ministry_id', ministryId).order('created_at')) as Row[];
    return rows.map(toPending);
  },

  async addPendingMember(ministryId, input) {
    const row = unwrap(
      await sb().from('pending_members').insert({ ministry_id: ministryId, ...pendingRow(input) }).select('*').single(),
      'Não foi possível cadastrar.',
    ) as Row;
    return toPending(row);
  },

  async updatePendingMember(id, patch) {
    unwrap(await sb().from('pending_members').update(pendingRow(patch)).eq('id', id).select('id').single(), 'Não foi possível salvar.');
  },

  async deletePendingMember(id) {
    unwrap(await sb().from('pending_members').delete().eq('id', id));
  },

  async markInviteSent(id) {
    unwrap(await sb().from('pending_members').update({ invited_at: new Date().toISOString() }).eq('id', id));
  },

  async claimInvitesByEmail() {
    const n = (unwrap(await sb().rpc('claim_invites_by_email')) as number) ?? 0;
    return n;
  },

  async peekInvite(code) {
    const r = unwrap(await sb().rpc('peek_invite', { p_code: code.trim() })) as Row | null;
    return r ? { kind: r.kind, name: r.name ?? null, church: r.church, ministry: r.ministry } : null;
  },

  // ------------------------------------------------------------ sugestões / novidades
  async listMySuggestions() {
    const rows = unwrap(await sb().from('feature_suggestions').select('*').eq('profile_id', myId()).order('created_at', { ascending: false })) as Row[];
    return rows.map(toSuggestion);
  },

  async createSuggestion(title, details) {
    unwrap(await sb().from('feature_suggestions').insert({ title: title.trim(), details: details?.trim() || null, profile_id: myId() }), 'Não foi possível enviar a sugestão.');
  },

  async deleteSuggestion(id) {
    unwrap(await sb().from('feature_suggestions').delete().eq('id', id));
  },

  async listAppUpdates() {
    const rows = unwrap(await sb().from('app_updates').select('*').order('created_at', { ascending: false }).limit(50)) as Row[];
    return rows.map((r) => ({ id: r.id, title: r.title, body: r.body, fromSuggestion: !!r.suggestion_id, createdAt: r.created_at }));
  },

  async isAppAdmin() {
    return !!unwrap(await sb().rpc('is_app_admin'));
  },

  async adminListSuggestions() {
    const rows = unwrap(await sb().rpc('admin_list_suggestions')) as Row[];
    return rows.map((r) => ({ ...toSuggestion(r), authorName: r.author_name, church: r.church }));
  },

  async setSuggestionStatus(id, status, note) {
    unwrap(await sb().from('feature_suggestions').update({ status, admin_note: note?.trim() || null }).eq('id', id));
  },

  async adoptSuggestion(id, title, body) {
    unwrap(await sb().rpc('adopt_suggestion', { p_id: id, p_title: title, p_body: body }));
  },

  async createMinistry(church, shortName) {
    const m = toMinistry(unwrap(await sb().rpc('create_ministry', { p_church: church, p_short_name: shortName })));
    usePreferences.getState().setActiveMinistry(m.id);
    return m;
  },

  async deleteAccount() {
    const uid = myId();
    // foto de perfil (o banco não apaga arquivos do Storage)
    const { data: files } = await sb().storage.from(AVATAR_BUCKET).list(uid);
    if (files?.length) await sb().storage.from(AVATAR_BUCKET).remove(files.map((f) => `${uid}/${f.name}`));
    unwrap(await sb().rpc('delete_my_account'), 'Não foi possível excluir a conta.');
    usePreferences.getState().setPushToken(null);
    channels.forEach((c) => sb().removeChannel(c));
    channels.clear();
    await sb().auth.signOut({ scope: 'local' });
  },

  async signOut() {
    const token = usePreferences.getState().pushToken;
    if (token) {
      await sb().from('push_tokens').delete().eq('token', token);
      usePreferences.getState().setPushToken(null);
    }
    channels.forEach((c) => sb().removeChannel(c));
    channels.clear();
    const { error } = await sb().auth.signOut();
    if (error) throw toFriendlyError(error);
  },

  // ------------------------------------------------------------ notificações
  async getNotificationSettings() {
    const uid = myId();
    const row = unwrap(await sb().from('notification_settings').select('*').eq('profile_id', uid).maybeSingle()) as Row | null;
    return {
      rehearsalNotifications: row?.rehearsal_notifications ?? true,
      chatNotifications: row?.chat_notifications ?? true,
      reminderMinutes: row?.reminder_minutes ?? 1440,
    };
  },

  async updateNotificationSettings(patch) {
    const row: Row = { profile_id: myId() };
    if (patch.rehearsalNotifications !== undefined) row.rehearsal_notifications = patch.rehearsalNotifications;
    if (patch.chatNotifications !== undefined) row.chat_notifications = patch.chatNotifications;
    if (patch.reminderMinutes !== undefined) row.reminder_minutes = patch.reminderMinutes;
    unwrap(await sb().from('notification_settings').upsert(row, { onConflict: 'profile_id' }), 'Não foi possível salvar as preferências.');
  },

  async savePushToken(token, platform) {
    unwrap(await sb().from('push_tokens').upsert({ token, platform, profile_id: myId(), updated_at: new Date().toISOString() }, { onConflict: 'token' }));
  },

  async removePushToken(token) {
    unwrap(await sb().from('push_tokens').delete().eq('token', token));
  },

  async listNotifications() {
    const rows = unwrap(
      await sb().from('notifications').select('id, kind, title, body, url, created_at, read_at').order('created_at', { ascending: false }).limit(60),
    ) as Row[];
    return rows.map((r) => ({ id: r.id, kind: r.kind, title: r.title, body: r.body, url: r.url, createdAt: r.created_at, readAt: r.read_at }));
  },

  async markNotificationsRead(ids) {
    let q = sb().from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null);
    if (ids?.length) q = q.in('id', ids);
    unwrap(await q);
  },

  // ------------------------------------------------------------ ensaios
  async listRehearsals(ministryId) {
    const uid = myId();
    const rows = unwrap(
      await sb()
        .from('rehearsals')
        .select('*, ministry:ministries(church), roles:rehearsal_roles(id, status, member_id, member:profiles(*)), songs:rehearsal_songs(count)')
        .eq('ministry_id', ministryId)
        .order('starts_at'),
    ) as Row[];
    return rows.map((r): RehearsalSummary => {
      const roles = (r.roles ?? []) as Row[];
      return {
        ...toRehearsal(r),
        myStatus: roles.find((x) => x.member_id === uid)?.status ?? null,
        confirmed: roles.filter((x) => x.status === 'confirmed' && x.member).map((x) => toProfile(x.member)),
        totalRoles: roles.length,
        songCount: r.songs?.[0]?.count ?? 0,
      };
    });
  },

  async getRehearsal(id) {
    return toRehearsal(unwrap(await sb().from('rehearsals').select('*, ministry:ministries(church)').eq('id', id).single(), 'Ensaio não encontrado.'));
  },

  async createRehearsal(ministryId, input) {
    const row = unwrap(
      await sb()
        .from('rehearsals')
        .insert({
          ministry_id: ministryId,
          title: input.title || `Ensaio · ${input.serviceType}`,
          service_type: input.serviceType,
          starts_at: input.startsAt,
          ends_at: input.endsAt,
          location: input.location,
          created_by: myId(),
        })
        .select('*, ministry:ministries(church)')
        .single(),
      'Não foi possível criar o ensaio.',
    );
    return toRehearsal(row);
  },

  // ------------------------------------------------------------ setlist
  async listSetlist(rehearsalId) {
    const rows = unwrap(await sb().from('rehearsal_songs').select('*, song:songs(*)').eq('rehearsal_id', rehearsalId).order('position')) as Row[];
    return rows.map(toSetlistItem);
  },

  async reorderSetlist(rehearsalId, orderedIds) {
    unwrap(await sb().rpc('reorder_setlist', { p_rehearsal: rehearsalId, p_ids: orderedIds }));
  },

  async addToSetlist(rehearsalId, songId, key, tag = null) {
    unwrap(await sb().rpc('add_to_setlist', { p_rehearsal: rehearsalId, p_song: songId, p_key: key, p_tag: tag }));
  },

  async removeFromSetlist(id) {
    unwrap(await sb().from('rehearsal_songs').delete().eq('id', id));
  },

  async updateSetlistItem(id, patch: Partial<Pick<RehearsalSong, 'key' | 'tag'>>) {
    unwrap(await sb().from('rehearsal_songs').update(patch).eq('id', id));
  },

  // ------------------------------------------------------------ escala
  async listRoster(rehearsalId) {
    const rows = unwrap(await sb().from('rehearsal_roles').select('*, member:profiles(*)').eq('rehearsal_id', rehearsalId)) as Row[];
    return rows
      .map((r): RosterItem => ({
        ...toRole(r),
        member: r.member ? toProfile(r.member) : r.pending_member_id && r.guest_name ? guestProfile(r.pending_member_id, r.guest_name) : null,
      }))
      .sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) || (a.createdAt ?? '').localeCompare(b.createdAt ?? '') || a.id.localeCompare(b.id));
  },

  async setRoleStatus(roleId, status) {
    const rows = unwrap(await sb().from('rehearsal_roles').update({ status }).eq('id', roleId).select('id')) as Row[];
    if (!rows.length) throw new Error('Você não tem permissão para fazer isso.');
  },

  async assignSlot(roleId, who) {
    const rows = unwrap(await sb().from('rehearsal_roles').update(slotRow(who)).eq('id', roleId).select('id')) as Row[];
    if (!rows.length) throw new Error('Você não tem permissão para editar a escala.');
  },

  async addSlot(rehearsalId, role, who) {
    unwrap(await sb().from('rehearsal_roles').insert({ rehearsal_id: rehearsalId, role, ...slotRow(who) }), 'Você não tem permissão para editar a escala.');
  },

  async removeSlot(roleId) {
    const rows = unwrap(await sb().from('rehearsal_roles').delete().eq('id', roleId).select('id')) as Row[];
    if (!rows.length) throw new Error('Você não tem permissão para editar a escala.');
  },

  // ------------------------------------------------------------ músicas
  async listSongs(ministryId) {
    return (unwrap(await sb().from('songs').select('*').eq('ministry_id', ministryId)) as Row[]).map(toSong);
  },

  async getSong(id) {
    return toSong(unwrap(await sb().from('songs').select('*').eq('id', id).single(), 'Música não encontrada.'));
  },

  async saveSong(id, ministryId, input) {
    const row = {
      title: input.title,
      artist: input.artist,
      original_key: input.originalKey,
      key: input.key,
      bpm: input.bpm,
      capo: input.capo,
      category: input.category,
      youtube_url: input.youtubeUrl,
      chart_url: input.chartUrl ?? null,
      duration_sec: input.durationSec,
      chordpro: input.chordpro,
    };
    const res = id
      ? await sb().from('songs').update(row).eq('id', id).select().single()
      : await sb().from('songs').insert({ ...row, ministry_id: ministryId, created_by: myId() }).select().single();
    return toSong(unwrap(res, 'Não foi possível salvar a música.'));
  },

  async getSongAudioUrl(path) {
    if (/^(https?|blob|file):/.test(path)) return path;
    const { data, error } = await sb().storage.from(SONG_AUDIO_BUCKET).createSignedUrl(path, 6 * 60 * 60);
    if (error) throw toFriendlyError(error, 'Não foi possível abrir o áudio.');
    return data?.signedUrl ?? null;
  },

  async uploadSongAudio(song, localUri) {
    const { body, ext, contentType } = await readLocalFile(localUri, 'm4a');
    const path = `${song.ministryId}/${song.id}/${uuid()}.${ext}`;
    await uploadFile(SONG_AUDIO_BUCKET, path, body, contentType);
    const res = await sb().from('songs').update({ audio_path: path, audio_offset_ms: 0 }).eq('id', song.id).select().single();
    const updated = toSong(unwrap(res, 'Não foi possível salvar o áudio.'));
    if (song.audioPath && song.audioPath !== path) await sb().storage.from(SONG_AUDIO_BUCKET).remove([song.audioPath]);
    return updated;
  },

  async removeSongAudio(song) {
    const res = await sb().from('songs').update({ audio_path: null, audio_offset_ms: 0 }).eq('id', song.id).select().single();
    const updated = toSong(unwrap(res, 'Não foi possível remover o áudio.'));
    if (song.audioPath) await sb().storage.from(SONG_AUDIO_BUCKET).remove([song.audioPath]);
    return updated;
  },

  async setSongAudioOffset(songId, ms) {
    unwrap(await sb().from('songs').update({ audio_offset_ms: Math.max(0, Math.min(60000, Math.round(ms))) }).eq('id', songId));
  },

  async saveBeatMap(songId, map) {
    unwrap(await sb().from('songs').update({ beat_map: map }).eq('id', songId));
  },

  // ------------------------------------------------------------ chat
  async listMessages(rehearsalId) {
    const rows = unwrap(
      await sb().from('messages').select('*, reads:message_reads(profile_id)').eq('rehearsal_id', rehearsalId).order('created_at').limit(500),
    ) as Row[];
    const urls = await signMedia(rows.map((r) => r.media_url));
    return rows.map((r) => toMessage(r, r.media_url ? (urls.get(r.media_url) ?? null) : null));
  },

  async unreadCount(ministryId) {
    return (unwrap(await sb().rpc('unread_count', { p_ministry: ministryId })) as number) ?? 0;
  },

  async sendMessage(input: NewMessage) {
    const uid = myId();
    let path: string | null = null;
    if (input.localUri) {
      const file = await readLocalFile(input.localUri, input.type === 'audio' ? 'm4a' : 'jpg');
      path = `${input.rehearsalId}/${uuid()}.${file.ext}`;
      await uploadFile(CHAT_BUCKET, path, file.body, file.contentType);
    }
    const row = unwrap(
      await sb()
        .from('messages')
        .insert({
          rehearsal_id: input.rehearsalId,
          author_id: uid,
          type: input.type,
          content: input.content ?? null,
          media_url: path,
          duration_sec: input.durationSec ?? null,
          waveform: input.waveform ?? null,
        })
        .select()
        .single(),
      'Mensagem não enviada.',
    );
    // mostra o arquivo local na hora; quem recebe usa a URL assinada
    return toMessage(row, input.localUri ?? null);
  },

  async markRead(_rehearsalId, ids) {
    if (!ids.length) return;
    unwrap(await sb().rpc('mark_messages_read', { p_ids: ids }));
  },

  subscribeChat(rehearsalId, onEvent: (e: ChatEvent) => void) {
    const uid = useAuth.getState().userId ?? 'anon';
    const channel = sb().channel(`chat:${rehearsalId}`, { config: { presence: { key: uid }, broadcast: { self: false } } });
    channel
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `rehearsal_id=eq.${rehearsalId}` }, async (payload) => {
        const r = payload.new as Row;
        const urls = await signMedia([r.media_url]);
        onEvent({ type: 'message', message: toMessage({ ...r, reads: [] }, r.media_url ? (urls.get(r.media_url) ?? null) : null) });
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'message_reads', filter: `rehearsal_id=eq.${rehearsalId}` }, (payload) => {
        const r = payload.new as Row;
        onEvent({ type: 'read', messageId: r.message_id, profileId: r.profile_id });
      })
      .on('presence', { event: 'sync' }, () => onEvent({ type: 'presence', online: Object.keys(channel.presenceState()) }))
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (payload?.profileId) onEvent({ type: 'typing', profileId: payload.profileId, typing: !!payload.typing });
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') channel.track({ online_at: new Date().toISOString() });
      });
    channels.set(rehearsalId, channel);
    return () => {
      channels.delete(rehearsalId);
      sb().removeChannel(channel);
    };
  },

  setTyping(rehearsalId, typing) {
    const uid = useAuth.getState().userId;
    channels.get(rehearsalId)?.send({ type: 'broadcast', event: 'typing', payload: { profileId: uid, typing } });
  },
};
