import type { BeatMap } from '@/lib/beatTracker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { MemberRole, Message, PendingMemberInput, PresenceStatus, RehearsalSong, RoleKey, SlotAssignee, Song, SuggestionStatus } from '@/types/models';

import { api } from './client';
import type { NewMessage, NewRehearsal, SetlistItem, SongInput } from './types';

export const qk = {
  session: ['session'] as const,
  members: (m: string) => ['members', m] as const,
  pendingMembers: (m: string) => ['pendingMembers', m] as const,
  rehearsals: (m: string) => ['rehearsals', m] as const,
  rehearsal: (id: string) => ['rehearsal', id] as const,
  setlist: (id: string) => ['setlist', id] as const,
  roster: (id: string) => ['roster', id] as const,
  songs: (m: string) => ['songs', m] as const,
  song: (id: string) => ['song', id] as const,
  messages: (id: string) => ['messages', id] as const,
  notifications: ['notifications'] as const,
  notificationSettings: ['notification-settings'] as const,
  joinRequests: (m: string) => ['join-requests', m] as const,
  myJoinRequests: ['my-join-requests'] as const,
  mySuggestions: ['my-suggestions'] as const,
  allSuggestions: ['all-suggestions'] as const,
  appUpdates: ['app-updates'] as const,
  isAppAdmin: ['is-app-admin'] as const,
};

// ---------------------------------------------------------------- sessão
export const useSession = (enabled = true) =>
  useQuery({ queryKey: qk.session, queryFn: () => api.getSession(), staleTime: Infinity, enabled });

/** Sessão garantida (as telas internas só renderizam após o login). */
export function useMe() {
  const { data } = useSession();
  return data!;
}

export const useMembers = (ministryId?: string) =>
  useQuery({ queryKey: qk.members(ministryId ?? ''), queryFn: () => api.listMembers(ministryId!), enabled: !!ministryId });

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Parameters<typeof api.updateProfile>[0]) => api.updateProfile(patch),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useUpdateMyInstruments(ministryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (instruments: string[]) => api.updateMyInstruments(ministryId, instruments),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.session });
      qc.invalidateQueries({ queryKey: qk.members(ministryId) });
    },
  });
}

export function useSetMemberRole(ministryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { profileId: string; role: MemberRole }) => api.setMemberRole(ministryId, v.profileId, v.role),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.members(ministryId) }),
  });
}

export function useJoinMinistry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => api.joinMinistry(code),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.session });
      qc.invalidateQueries({ queryKey: qk.myJoinRequests });
    },
  });
}

// ---------------------------------------------------------------- convites e pedidos
/** Meus pedidos aguardando aprovação; confere de tempos em tempos se já fui aceito. */
export const useMyJoinRequests = (enabled = true) =>
  useQuery({ queryKey: qk.myJoinRequests, queryFn: () => api.myJoinRequests(), enabled, refetchInterval: 15_000 });

export const useJoinRequests = (ministryId: string, enabled = true) =>
  useQuery({ queryKey: qk.joinRequests(ministryId), queryFn: () => api.listJoinRequests(ministryId), enabled, refetchInterval: 30_000 });

export function useRespondJoinRequest(ministryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { profileId: string; accept: boolean }) => api.respondJoinRequest(ministryId, v.profileId, v.accept),
    meta: { errorTitle: 'Não foi possível responder' },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: qk.joinRequests(ministryId) });
      qc.invalidateQueries({ queryKey: qk.members(ministryId) });
    },
  });
}

export const usePendingMembers = (ministryId: string, enabled = true) =>
  useQuery({ queryKey: qk.pendingMembers(ministryId), queryFn: () => api.listPendingMembers(ministryId), enabled: enabled && !!ministryId });

export function usePendingMemberActions(ministryId: string) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: qk.pendingMembers(ministryId) });
  return {
    add: useMutation({
      mutationFn: (input: PendingMemberInput) => api.addPendingMember(ministryId, input),
      meta: { errorTitle: 'Não foi possível cadastrar' },
      onSettled: refresh,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; patch: Partial<PendingMemberInput> }) => api.updatePendingMember(v.id, v.patch),
      meta: { errorTitle: 'Não foi possível salvar' },
      onSettled: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: string) => api.deletePendingMember(id),
      meta: { errorTitle: 'Não foi possível remover' },
      onSettled: refresh,
    }),
    markSent: useMutation({ mutationFn: (id: string) => api.markInviteSent(id), onSettled: refresh }),
  };
}

export function useMinistrySettings(ministryId: string) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: qk.session });
  return {
    setApproval: useMutation({
      mutationFn: (value: boolean) => api.setJoinRequiresApproval(ministryId, value),
      meta: { errorTitle: 'Não foi possível salvar' },
      onSettled: refresh,
    }),
    rotateCode: useMutation({
      mutationFn: () => api.rotateInviteCode(ministryId),
      meta: { errorTitle: 'Não foi possível gerar outro código' },
      onSettled: refresh,
    }),
  };
}

// ---------------------------------------------------------------- ensaios
export const useRehearsals = (ministryId?: string) =>
  useQuery({ queryKey: qk.rehearsals(ministryId ?? ''), queryFn: () => api.listRehearsals(ministryId!), enabled: !!ministryId });

export const useRehearsal = (id: string) => useQuery({ queryKey: qk.rehearsal(id), queryFn: () => api.getRehearsal(id) });

export function useCreateRehearsal(ministryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: NewRehearsal) => api.createRehearsal(ministryId, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.rehearsals(ministryId) }),
  });
}

// ---------------------------------------------------------------- setlist
export const useSetlist = (rehearsalId: string) =>
  useQuery({ queryKey: qk.setlist(rehearsalId), queryFn: () => api.listSetlist(rehearsalId) });

export function useReorderSetlist(rehearsalId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (items: SetlistItem[]) => api.reorderSetlist(rehearsalId, items.map((i) => i.id)),
    meta: { errorTitle: 'Não foi possível reordenar' },
    onMutate: async (items) => {
      await qc.cancelQueries({ queryKey: qk.setlist(rehearsalId) });
      const prev = qc.getQueryData<SetlistItem[]>(qk.setlist(rehearsalId));
      qc.setQueryData(
        qk.setlist(rehearsalId),
        items.map((it, i) => ({ ...it, position: i + 1 })),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(qk.setlist(rehearsalId), ctx.prev),
  });
}

export function useAddToSetlist(rehearsalId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { songId: string; key: string; tag?: string | null }) => api.addToSetlist(rehearsalId, v.songId, v.key, v.tag),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.setlist(rehearsalId) });
      qc.invalidateQueries({ queryKey: ['rehearsals'] });
    },
  });
}

export function useRemoveFromSetlist(rehearsalId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.removeFromSetlist(id),
    meta: { errorTitle: 'Não foi possível remover a música' },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.setlist(rehearsalId) }),
  });
}

export function useUpdateSetlistItem(rehearsalId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; patch: Partial<Pick<RehearsalSong, 'key' | 'tag'>> }) => api.updateSetlistItem(v.id, v.patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.setlist(rehearsalId) }),
  });
}

// ---------------------------------------------------------------- escala
export const useRoster = (rehearsalId: string) =>
  useQuery({ queryKey: qk.roster(rehearsalId), queryFn: () => api.listRoster(rehearsalId) });

export function useSetRoleStatus(rehearsalId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { roleId: string; status: PresenceStatus }) => api.setRoleStatus(v.roleId, v.status),
    meta: { errorTitle: 'Não foi possível atualizar sua presença' },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.roster(rehearsalId) });
      qc.invalidateQueries({ queryKey: ['rehearsals'] });
    },
  });
}

export function useRosterActions(rehearsalId: string) {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: qk.roster(rehearsalId) });
    qc.invalidateQueries({ queryKey: ['rehearsals'] });
  };
  return {
    assign: useMutation({
      mutationFn: (v: { roleId: string; who: SlotAssignee }) => api.assignSlot(v.roleId, v.who),
      meta: { errorTitle: 'Não foi possível editar a escala' },
      onSettled: refresh,
    }),
    add: useMutation({
      mutationFn: (v: { role: RoleKey; who?: SlotAssignee }) => api.addSlot(rehearsalId, v.role, v.who),
      meta: { errorTitle: 'Não foi possível abrir a vaga' },
      onSettled: refresh,
    }),
    remove: useMutation({
      mutationFn: (roleId: string) => api.removeSlot(roleId),
      meta: { errorTitle: 'Não foi possível remover a vaga' },
      onSettled: refresh,
    }),
  };
}

// ---------------------------------------------------------------- músicas
export const useSongs = (ministryId?: string) =>
  useQuery({ queryKey: qk.songs(ministryId ?? ''), queryFn: () => api.listSongs(ministryId!), enabled: !!ministryId });

export const useSong = (id: string) => useQuery({ queryKey: qk.song(id), queryFn: () => api.getSong(id), enabled: !!id });

export function useSaveSong(ministryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string | null; input: SongInput }) => api.saveSong(v.id, ministryId, v.input),
    onSuccess: (song) => {
      qc.setQueryData(qk.song(song.id), song);
      qc.invalidateQueries({ queryKey: qk.songs(ministryId) });
      qc.invalidateQueries({ queryKey: ['setlist'] });
    },
  });
}

export const useSongAudioUrl = (path: string | null | undefined) =>
  useQuery({ queryKey: ['song-audio', path], queryFn: () => api.getSongAudioUrl(path!), enabled: !!path, staleTime: 5 * 60 * 60 * 1000 });

export function useSongAudioActions(song: Song | undefined) {
  const qc = useQueryClient();
  const done = (s: Song) => {
    qc.setQueryData(qk.song(s.id), s);
    qc.invalidateQueries({ queryKey: qk.songs(s.ministryId) });
  };
  return {
    upload: useMutation({ mutationFn: (uri: string) => api.uploadSongAudio(song!, uri), onSuccess: done, meta: { errorTitle: 'Não foi possível enviar o áudio' } }),
    remove: useMutation({ mutationFn: () => api.removeSongAudio(song!), onSuccess: done, meta: { errorTitle: 'Não foi possível remover o áudio' } }),
    beatMap: useMutation({
      mutationFn: (map: BeatMap | null) => api.saveBeatMap(song!.id, map),
      onSuccess: (_, map) => {
        if (!song) return;
        const cur = qc.getQueryData<Song>(qk.song(song.id)) ?? song;
        qc.setQueryData(qk.song(song.id), { ...cur, beatMap: map });
      },
    }),
    offset: useMutation({
      mutationFn: (ms: number) => api.setSongAudioOffset(song!.id, ms),
      onSuccess: (_, ms) => song && qc.setQueryData(qk.song(song.id), { ...song, audioOffsetMs: Math.round(ms) }),
      meta: { errorTitle: 'Não foi possível salvar o ajuste' },
    }),
  };
}

// ---------------------------------------------------------------- chat
export const useMessages = (rehearsalId: string) =>
  useQuery({ queryKey: qk.messages(rehearsalId), queryFn: () => api.listMessages(rehearsalId) });

export function useUnreadCount() {
  const { data: session } = useSession();
  const ministryId = session?.ministry.id;
  const q = useQuery({ queryKey: ['unread', ministryId], queryFn: () => api.unreadCount(ministryId!), enabled: !!ministryId });
  return q.data ?? 0;
}

export function useSendMessage(rehearsalId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: Omit<NewMessage, 'rehearsalId'>) => api.sendMessage({ ...v, rehearsalId }),
    // mostra a mensagem enviada mesmo antes (ou sem) o evento do Realtime
    onSuccess: (msg) =>
      qc.setQueryData<Message[]>(qk.messages(rehearsalId), (prev = []) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg])),
  });
}

// ---------------------------------------------------------------- notificações
export const useNotifications = () =>
  useQuery({ queryKey: qk.notifications, queryFn: () => api.listNotifications(), refetchInterval: 60_000 });

export function useUnreadNotifications() {
  const q = useNotifications();
  return (q.data ?? []).filter((n) => !n.readAt).length;
}

export function useMarkNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids?: string[]) => api.markNotificationsRead(ids),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.notifications }),
  });
}

// ---------------------------------------------------------------- sugestões e novidades
export const useMySuggestions = () => useQuery({ queryKey: qk.mySuggestions, queryFn: () => api.listMySuggestions() });
export const useAppUpdates = () => useQuery({ queryKey: qk.appUpdates, queryFn: () => api.listAppUpdates(), staleTime: 5 * 60_000 });
export const useIsAppAdmin = () => useQuery({ queryKey: qk.isAppAdmin, queryFn: () => api.isAppAdmin(), staleTime: Infinity });
export const useAllSuggestions = (enabled: boolean) =>
  useQuery({ queryKey: qk.allSuggestions, queryFn: () => api.adminListSuggestions(), enabled });

export function useSuggestionActions() {
  const qc = useQueryClient();
  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: qk.mySuggestions }),
      qc.invalidateQueries({ queryKey: qk.allSuggestions }),
      qc.invalidateQueries({ queryKey: qk.appUpdates }),
    ]);
  return {
    create: useMutation({
      mutationFn: (v: { title: string; details: string | null }) => api.createSuggestion(v.title, v.details),
      meta: { errorTitle: 'Não foi possível enviar' },
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: string) => api.deleteSuggestion(id), meta: { errorTitle: 'Não foi possível apagar' }, onSettled: refresh }),
    setStatus: useMutation({
      mutationFn: (v: { id: string; status: SuggestionStatus; note?: string | null }) => api.setSuggestionStatus(v.id, v.status, v.note),
      meta: { errorTitle: 'Não foi possível atualizar' },
      onSettled: refresh,
    }),
    adopt: useMutation({
      mutationFn: (v: { id: string; title: string; body: string }) => api.adoptSuggestion(v.id, v.title, v.body),
      meta: { errorTitle: 'Não foi possível publicar' },
      onSettled: refresh,
    }),
  };
}
