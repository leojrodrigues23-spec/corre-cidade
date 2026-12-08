/**
 * Backend em memória usado enquanto o Supabase não está configurado
 * (ou quando EXPO_PUBLIC_USE_MOCK=1). Simula latência e eventos em tempo real.
 */
import * as mock from '@/data/mock';
import { guestProfile } from '@/types/models';
import type { AppNotification, AppUpdate, FeatureSuggestion, PendingMember, RehearsalRole, SlotAssignee, Message, PresenceStatus, Rehearsal, Song } from '@/types/models';

import type { Backend, ChatEvent, NewMessage, NewRehearsal, RosterItem, SetlistItem, SongInput } from './types';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const wait = (ms = 220) => new Promise((r) => setTimeout(r, ms));
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const db = {
  profiles: clone(mock.profiles),
  members: clone(mock.members),
  ministries: clone(mock.ministries),
  songs: clone(mock.songs),
  rehearsals: clone(mock.rehearsals),
  rehearsalSongs: clone(mock.rehearsalSongs),
  rehearsalRoles: clone(mock.rehearsalRoles),
  messages: clone(mock.messages),
  // pedido de exemplo para o líder ver a tela de aprovação
  suggestions: [
    { id: 'sg-1', title: 'Metrônomo no ensaio', details: 'Tocar o BPM da música enquanto a banda ensaia.', status: 'planned', adminNote: null, createdAt: new Date(Date.now() - 3 * 86_400_000).toISOString() },
  ] as FeatureSuggestion[],
  updates: [
    { id: 'up-1', title: 'Sugestões de funções', body: 'Tem uma ideia para o app? Envie em Perfil → Sugerir uma função. Quando ela for adicionada, aparece aqui.', fromSuggestion: false, createdAt: new Date().toISOString() },
    { id: 'up-2', title: 'Convite por link', body: 'O líder manda um link pelo WhatsApp e a pessoa já entra na equipe ao criar a conta.', fromSuggestion: false, createdAt: new Date(Date.now() - 86_400_000).toISOString() },
  ] as AppUpdate[],
  pending: [
    { id: 'pm-1', ministryId: mock.ministries[0].id, name: 'Juliano Silva', title: 'Ministro', role: 'admin', instruments: ['Vocal'], email: null, phone: null, token: 'JULIANO234', invitedAt: null, createdAt: new Date().toISOString() },
    { id: 'pm-2', ministryId: mock.ministries[0].id, name: 'Rita', title: 'Back vocal', role: 'member', instruments: ['Vocal'], email: 'rita@exemplo.com', phone: '5511999990000', token: 'RITA234567', invitedAt: new Date().toISOString(), createdAt: new Date().toISOString() },
  ] as (PendingMember & { ministryId: string })[],
  joinRequests: [{ ministryId: mock.ministries[0].id, profileId: 'p-pedido', fullName: 'Rafael Souza', avatarUrl: null as string | null, createdAt: new Date().toISOString() }],
};

function setSlot(r: RehearsalRole, who: SlotAssignee) {
  r.memberId = who?.kind === 'member' ? who.id : null;
  r.pendingMemberId = who?.kind === 'pending' ? who.id : null;
  r.guestName = who?.kind === 'pending' ? (db.pending.find((p) => p.id === who.id)?.name ?? null) : null;
  r.status = 'pending';
}

const notifSettings = { rehearsalNotifications: true, chatNotifications: true, reminderMinutes: 1440 };
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const notifications: AppNotification[] = [
  { id: 'n1', kind: 'chat', title: 'Chat · Culto de Domingo', body: 'Lucas Mendes: 📷 Palco montado e pedaleira pronta pro ensaio!', url: '/ensaio/r-domingo/chat', createdAt: minutesAgo(4), readAt: null },
  { id: 'n2', kind: 'scheduled', title: 'Você foi escalado(a) 🎵', body: 'Vocal Principal · Culto de Santa Ceia. Confirme sua presença.', url: '/ensaio/r-ceia?aba=escala', createdAt: minutesAgo(60 * 20), readAt: null },
  { id: 'n3', kind: 'scheduled', title: 'Você foi escalado(a) 🎵', body: 'Violão · Cantata de Natal. Confirme sua presença.', url: '/ensaio/r-natal?aba=escala', createdAt: minutesAgo(60 * 26), readAt: minutesAgo(60 * 24) },
  { id: 'n4', kind: 'new_rehearsal', title: 'Novo ensaio marcado', body: 'Cantata de Natal · Templo', url: '/ensaio/r-natal', createdAt: minutesAgo(60 * 50), readAt: minutesAgo(60 * 48) },
];

const listeners = new Map<string, Set<(e: ChatEvent) => void>>();
const emit = (rehearsalId: string, e: ChatEvent) => listeners.get(rehearsalId)?.forEach((fn) => fn(e));

const profile = (id: string | null) => (id ? (db.profiles.find((p) => p.id === id) ?? null) : null);
const notFound = (what: string): never => {
  throw new Error(`${what} não encontrado(a).`);
};

export const mockBackend: Backend = {
  kind: 'mock',

  async getSession() {
    await wait(80);
    const me = profile(mock.ME_ID)!;
    const membership = db.members.find((m) => m.profileId === me.id)!;
    const ministry = db.ministries.find((m) => m.id === membership.ministryId)!;
    return {
      profile: clone(me),
      ministry: clone(ministry),
      role: membership.role,
      instruments: [...membership.instruments],
      ministries: db.members
        .filter((m) => m.profileId === me.id)
        .map((m) => ({ ministry: clone(db.ministries.find((x) => x.id === m.ministryId)!), role: m.role })),
    };
  },

  async listMembers(ministryId) {
    await wait();
    return db.members.filter((m) => m.ministryId === ministryId).map((m) => ({ ...clone(m), profile: clone(profile(m.profileId)!) }));
  },

  async updateProfile(patch) {
    await wait();
    const me = profile(mock.ME_ID)!;
    const { localAvatarUri, ...rest } = patch;
    Object.assign(me, rest, localAvatarUri ? { avatarUrl: localAvatarUri } : null);
    return clone(me);
  },

  async updateMyInstruments(ministryId, instruments) {
    await wait();
    const m = db.members.find((x) => x.ministryId === ministryId && x.profileId === mock.ME_ID) ?? notFound('Membro');
    m.instruments = [...instruments];
  },

  async setMemberRole(ministryId, profileId, role) {
    await wait();
    const m = db.members.find((x) => x.ministryId === ministryId && x.profileId === profileId) ?? notFound('Membro');
    m.role = role;
  },

  async joinMinistry(code) {
    await wait(400);
    const personal = db.pending.find((x) => x.token === code.trim().toUpperCase());
    if (personal) db.pending = db.pending.filter((x) => x !== personal);
    const ministry = db.ministries.find((x) => x.id === personal?.ministryId || x.inviteCode.toUpperCase() === code.trim().toUpperCase());
    if (!ministry) throw new Error('Código de convite inválido ou expirado.');
    const base = { ministryId: ministry.id, church: ministry.church, name: ministry.name };
    if (db.members.some((m) => m.ministryId === ministry.id && m.profileId === mock.ME_ID)) return { status: 'joined', ...base };
    if (ministry.joinRequiresApproval) return { status: 'pending', ...base };
    db.members.push({ ministryId: ministry.id, profileId: mock.ME_ID, role: 'member', instruments: [] });
    return { status: 'joined', ...base };
  },

  async myJoinRequests() {
    await wait();
    return [];
  },

  async cancelJoinRequest() {
    await wait();
  },

  async listJoinRequests(ministryId) {
    await wait();
    return clone(db.joinRequests.filter((r) => r.ministryId === ministryId));
  },

  async respondJoinRequest(ministryId, profileId, accept) {
    await wait();
    const i = db.joinRequests.findIndex((r) => r.ministryId === ministryId && r.profileId === profileId);
    if (i < 0) throw new Error('Este pedido não existe mais.');
    const [req] = db.joinRequests.splice(i, 1);
    if (accept) {
      db.profiles.push({ ...clone(db.profiles[0]), id: req.profileId, fullName: req.fullName, displayName: req.fullName, avatarUrl: null, title: null });
      db.members.push({ ministryId, profileId: req.profileId, role: 'member', instruments: [] });
    }
  },

  async setJoinRequiresApproval(ministryId, value) {
    await wait();
    (db.ministries.find((m) => m.id === ministryId) ?? notFound('Ministério')).joinRequiresApproval = value;
  },

  async listMySuggestions() {
    await wait();
    return clone(db.suggestions);
  },

  async createSuggestion(title, details) {
    await wait(300);
    db.suggestions.unshift({ id: uid('sg'), title: title.trim(), details: details?.trim() || null, status: 'new', adminNote: null, createdAt: new Date().toISOString() });
  },

  async deleteSuggestion(id) {
    await wait();
    db.suggestions = db.suggestions.filter((s) => s.id !== id);
  },

  async listAppUpdates() {
    await wait();
    return clone(db.updates);
  },

  async isAppAdmin() {
    return true; // na demonstração dá para ver a área do administrador do app
  },

  async adminListSuggestions() {
    await wait();
    return clone(db.suggestions.map((s) => ({ ...s, authorName: 'Marcos Silva', church: 'IB Nova Vida' })));
  },

  async setSuggestionStatus(id, status, note) {
    await wait();
    const s = db.suggestions.find((x) => x.id === id) ?? notFound('Sugestão');
    s.status = status;
    s.adminNote = note?.trim() || null;
  },

  async adoptSuggestion(id, title, body) {
    await wait();
    const s = db.suggestions.find((x) => x.id === id) ?? notFound('Sugestão');
    s.status = 'done';
    db.updates.unshift({ id: uid('up'), title, body, fromSuggestion: true, createdAt: new Date().toISOString() });
  },

  async rotateInviteCode(ministryId) {
    await wait();
    const m = db.ministries.find((x) => x.id === ministryId) ?? notFound('Ministério');
    m.inviteCode = `${m.shortName.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    return m.inviteCode;
  },

  async listPendingMembers(ministryId) {
    await wait();
    return db.pending.filter((p) => p.ministryId === ministryId);
  },

  async addPendingMember(ministryId, input) {
    await wait();
    const p = {
      id: `pm-${Date.now()}`,
      ministryId,
      name: input.name.trim(),
      title: input.title?.trim() || null,
      role: input.role ?? 'member',
      instruments: input.instruments ?? [],
      email: input.email?.trim().toLowerCase() || null,
      phone: input.phone?.replace(/\D/g, '') || null,
      token: Math.random().toString(36).slice(2, 12).toUpperCase(),
      invitedAt: null,
      createdAt: new Date().toISOString(),
    };
    db.pending.push(p);
    return p;
  },

  async updatePendingMember(id, patch) {
    await wait();
    const p = db.pending.find((x) => x.id === id) ?? notFound('Integrante');
    Object.assign(p, {
      ...patch,
      ...(patch.email !== undefined ? { email: patch.email?.trim().toLowerCase() || null } : {}),
      ...(patch.phone !== undefined ? { phone: patch.phone?.replace(/\D/g, '') || null } : {}),
    });
  },

  async deletePendingMember(id) {
    await wait();
    db.pending = db.pending.filter((x) => x.id !== id);
  },

  async markInviteSent(id) {
    const p = db.pending.find((x) => x.id === id);
    if (p) p.invitedAt = new Date().toISOString();
  },

  async claimInvitesByEmail() {
    return 0;
  },

  async peekInvite(code) {
    const p = db.pending.find((x) => x.token === code.toUpperCase());
    const m = db.ministries.find((x) => x.id === p?.ministryId || x.inviteCode.toUpperCase() === code.toUpperCase());
    return m ? { kind: p ? 'personal' : 'ministry', name: p?.name ?? null, church: m.church, ministry: m.name } : null;
  },

  async createMinistry(church, shortName) {
    await wait(400);
    const ministry = { id: uid('min'), name: 'Ministério de Louvor', church, shortName, joinRequiresApproval: false, inviteCode: `${shortName.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}` };
    db.ministries.push(ministry);
    db.members.push({ ministryId: ministry.id, profileId: mock.ME_ID, role: 'admin', instruments: [] });
    return clone(ministry);
  },

  async deleteAccount() {
    await wait(300);
  },

  async signOut() {
    await wait(100);
  },

  async getNotificationSettings() {
    await wait(60);
    return { ...notifSettings };
  },

  async updateNotificationSettings(patch) {
    await wait(120);
    Object.assign(notifSettings, patch);
  },

  async savePushToken() {},
  async removePushToken() {},

  async listNotifications() {
    await wait();
    return clone(notifications);
  },

  async markNotificationsRead(ids) {
    await wait(60);
    const now = new Date().toISOString();
    notifications.forEach((n) => {
      if (!n.readAt && (!ids?.length || ids.includes(n.id))) n.readAt = now;
    });
  },

  async listRehearsals(ministryId) {
    await wait();
    return db.rehearsals
      .filter((r) => r.ministryId === ministryId)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .map((r) => {
        const roles = db.rehearsalRoles.filter((x) => x.rehearsalId === r.id);
        const mine = roles.find((x) => x.memberId === mock.ME_ID);
        return {
          ...clone(r),
          myStatus: mine?.status ?? null,
          confirmed: roles.filter((x) => x.status === 'confirmed' && x.memberId).map((x) => clone(profile(x.memberId)!)),
          totalRoles: roles.length,
          songCount: db.rehearsalSongs.filter((x) => x.rehearsalId === r.id).length,
        };
      });
  },

  async getRehearsal(id) {
    await wait(120);
    return clone(db.rehearsals.find((r) => r.id === id) ?? notFound('Ensaio'));
  },

  async createRehearsal(ministryId, input: NewRehearsal) {
    await wait();
    const r: Rehearsal = {
      id: uid('r'),
      ministryId,
      title: input.title || `Ensaio · ${input.serviceType}`,
      serviceType: input.serviceType,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      location: input.location,
      church: db.ministries.find((m) => m.id === ministryId)?.church ?? '',
    };
    db.rehearsals.push(r);
    // escala vazia com as 7 funções
    (['vocal_principal', 'back_vocal', 'guitarra', 'violao', 'baixo', 'teclado', 'bateria'] as const).forEach((role, i) =>
      db.rehearsalRoles.push({ id: uid(`rr${i}`), rehearsalId: r.id, role, memberId: null, status: 'pending' }),
    );
    return clone(r);
  },

  async listSetlist(rehearsalId) {
    await wait();
    return db.rehearsalSongs
      .filter((x) => x.rehearsalId === rehearsalId)
      .sort((a, b) => a.position - b.position)
      .map((x): SetlistItem => ({ ...clone(x), song: clone(db.songs.find((s) => s.id === x.songId)!) }));
  },

  async reorderSetlist(rehearsalId, orderedIds) {
    await wait(150);
    orderedIds.forEach((id, i) => {
      const item = db.rehearsalSongs.find((x) => x.id === id && x.rehearsalId === rehearsalId);
      if (item) item.position = i + 1;
    });
  },

  async addToSetlist(rehearsalId, songId, key, tag = null) {
    await wait();
    const items = db.rehearsalSongs.filter((x) => x.rehearsalId === rehearsalId);
    if (items.some((x) => x.songId === songId)) throw new Error('Essa música já está no setlist.');
    db.rehearsalSongs.push({ id: uid('rs'), rehearsalId, songId, key, tag, position: items.length + 1 });
  },

  async removeFromSetlist(id) {
    await wait();
    db.rehearsalSongs = db.rehearsalSongs.filter((x) => x.id !== id);
  },

  async updateSetlistItem(id, patch) {
    await wait(150);
    const item = db.rehearsalSongs.find((x) => x.id === id) ?? notFound('Música do setlist');
    Object.assign(item, patch);
  },

  async listRoster(rehearsalId) {
    await wait();
    const order = ['vocal_principal', 'back_vocal', 'guitarra', 'violao', 'baixo', 'teclado', 'bateria'];
    return db.rehearsalRoles
      .filter((x) => x.rehearsalId === rehearsalId)
      .sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role) || (a.createdAt ?? '').localeCompare(b.createdAt ?? ''))
      .map((x): RosterItem => ({
        ...clone(x),
        member: x.pendingMemberId && x.guestName ? guestProfile(x.pendingMemberId, x.guestName) : clone(profile(x.memberId)),
      }));
  },

  async setRoleStatus(roleId, status: PresenceStatus) {
    await wait(200);
    const r = db.rehearsalRoles.find((x) => x.id === roleId) ?? notFound('Função');
    r.status = status;
  },

  async assignSlot(roleId, who) {
    await wait(200);
    const r = db.rehearsalRoles.find((x) => x.id === roleId) ?? notFound('Vaga');
    setSlot(r, who);
  },

  async addSlot(rehearsalId, role, who) {
    await wait(200);
    const r: RehearsalRole = { id: uid('rr'), rehearsalId, role, memberId: null, status: 'pending', createdAt: new Date().toISOString() };
    setSlot(r, who ?? null);
    db.rehearsalRoles.push(r);
  },

  async removeSlot(roleId) {
    await wait(200);
    db.rehearsalRoles = db.rehearsalRoles.filter((x) => x.id !== roleId);
  },

  async listSongs(ministryId) {
    await wait();
    return clone(db.songs.filter((s) => s.ministryId === ministryId));
  },

  async getSong(id) {
    await wait(120);
    return clone(db.songs.find((s) => s.id === id) ?? notFound('Música'));
  },

  async saveSong(id, ministryId, input: SongInput) {
    await wait();
    if (id) {
      const s = db.songs.find((x) => x.id === id) ?? notFound('Música');
      Object.assign(s, input, { updatedAt: new Date().toISOString() });
      return clone(s);
    }
    const s: Song = { ...input, id: uid('s'), ministryId, timesPlayed: 0, updatedAt: new Date().toISOString() };
    db.songs.push(s);
    return clone(s);
  },

  async getSongAudioUrl(path) {
    return /^(https?|blob|file):/.test(path) ? path : null;
  },

  async uploadSongAudio(song, localUri) {
    await wait();
    const s = db.songs.find((x) => x.id === song.id) ?? notFound('Música');
    Object.assign(s, { audioPath: localUri, audioOffsetMs: 0, beatMap: null });
    return clone(s);
  },

  async removeSongAudio(song) {
    await wait();
    const s = db.songs.find((x) => x.id === song.id) ?? notFound('Música');
    Object.assign(s, { audioPath: null, audioOffsetMs: 0 });
    return clone(s);
  },

  async setSongAudioOffset(songId, ms) {
    const s = db.songs.find((x) => x.id === songId) ?? notFound('Música');
    s.audioOffsetMs = Math.round(ms);
  },

  async saveBeatMap(songId, map) {
    const s = db.songs.find((x) => x.id === songId) ?? notFound('Música');
    s.beatMap = map;
  },

  async listMessages(rehearsalId) {
    await wait();
    return clone(db.messages.filter((m) => m.rehearsalId === rehearsalId).sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
  },

  async unreadCount(ministryId) {
    await wait(60);
    const ids = new Set(db.rehearsals.filter((r) => r.ministryId === ministryId).map((r) => r.id));
    return db.messages.filter((m) => ids.has(m.rehearsalId) && m.authorId !== mock.ME_ID && !m.readBy.includes(mock.ME_ID)).length;
  },

  async sendMessage(input: NewMessage) {
    await wait(250);
    const msg: Message = {
      id: uid('m'),
      rehearsalId: input.rehearsalId,
      authorId: mock.ME_ID,
      type: input.type,
      content: input.content ?? null,
      mediaUrl: input.localUri ?? null,
      durationSec: input.durationSec ?? null,
      waveform: input.waveform ?? null,
      createdAt: new Date().toISOString(),
      readBy: [],
    };
    db.messages.push(msg);
    emit(input.rehearsalId, { type: 'message', message: clone(msg) });

    // Simula outra pessoa lendo a mensagem
    setTimeout(() => {
      msg.readBy.push('u-ana');
      emit(input.rehearsalId, { type: 'read', messageId: msg.id, profileId: 'u-ana' });
    }, 1500);
    return clone(msg);
  },

  async markRead(rehearsalId, ids) {
    for (const m of db.messages) {
      if (m.rehearsalId === rehearsalId && ids.includes(m.id) && !m.readBy.includes(mock.ME_ID)) m.readBy.push(mock.ME_ID);
    }
  },

  subscribeChat(rehearsalId, onEvent) {
    let set = listeners.get(rehearsalId);
    if (!set) listeners.set(rehearsalId, (set = new Set()));
    set.add(onEvent);
    onEvent({ type: 'presence', online: mock.onlineByRehearsal[rehearsalId] ?? [mock.ME_ID] });

    // Demonstração: alguém começa a digitar alguns segundos depois de abrir o chat
    const t1 = setTimeout(() => onEvent({ type: 'typing', profileId: 'u-ana', typing: true }), 2500);
    const t2 = setTimeout(() => onEvent({ type: 'typing', profileId: 'u-ana', typing: false }), 7000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      set!.delete(onEvent);
    };
  },

  setTyping() {
    /* no mock, nada a transmitir */
  },
};
