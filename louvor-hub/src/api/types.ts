import type { BeatMap } from '@/lib/beatTracker';
import type {
  AppNotification,
  AppUpdate,
  FeatureSuggestion,
  SuggestionStatus,
  JoinRequest,
  JoinResult,
  SlotAssignee,
  InvitePeek,
  PendingMember,
  PendingMemberInput,
  PendingJoin,
  NotificationSettings,
  MemberRole,
  Message,
  MessageType,
  Ministry,
  MinistryMember,
  PresenceStatus,
  Profile,
  Rehearsal,
  RehearsalRole,
  RehearsalSong,
  RoleKey,
  Song,
} from '@/types/models';

export type MemberWithProfile = MinistryMember & { profile: Profile };

export type Session = {
  profile: Profile;
  ministry: Ministry;
  role: MemberRole;
  instruments: string[];
  /** Outros ministérios do usuário (multi-igreja). */
  ministries: { ministry: Ministry; role: MemberRole }[];
};

export type RehearsalSummary = Rehearsal & {
  myStatus: PresenceStatus | null;
  confirmed: Profile[];
  totalRoles: number;
  songCount: number;
};

export type SetlistItem = RehearsalSong & { song: Song };
export type RosterItem = RehearsalRole & { member: Profile | null };

export type NewMessage = {
  rehearsalId: string;
  type: MessageType;
  content?: string | null;
  /** URI local (arquivo) — o backend faz o upload e grava a URL pública. */
  localUri?: string | null;
  durationSec?: number | null;
  waveform?: number[] | null;
};

export type NewRehearsal = Pick<Rehearsal, 'serviceType' | 'startsAt' | 'endsAt' | 'location'> & { title?: string };

export type SongInput = Omit<Song, 'id' | 'ministryId' | 'timesPlayed' | 'updatedAt'>;

export type ChatEvent =
  | { type: 'message'; message: Message }
  | { type: 'read'; messageId: string; profileId: string }
  | { type: 'typing'; profileId: string; typing: boolean }
  | { type: 'presence'; online: string[] };

export interface Backend {
  readonly kind: 'mock' | 'supabase';
  getSession(): Promise<Session | null>;
  listMembers(ministryId: string): Promise<MemberWithProfile[]>;
  updateProfile(patch: Partial<Pick<Profile, 'fullName' | 'displayName' | 'avatarUrl' | 'title'>> & { localAvatarUri?: string }): Promise<Profile>;
  updateMyInstruments(ministryId: string, instruments: string[]): Promise<void>;
  setMemberRole(ministryId: string, profileId: string, role: MemberRole): Promise<void>;
  /** Usa o código de convite: entra direto ou fica aguardando aprovação. */
  joinMinistry(code: string): Promise<JoinResult>;
  /** Meus pedidos aguardando aprovação. */
  myJoinRequests(): Promise<PendingJoin[]>;
  cancelJoinRequest(ministryId: string): Promise<void>;
  /** Pedidos pendentes do ministério (líderes). */
  listJoinRequests(ministryId: string): Promise<JoinRequest[]>;
  respondJoinRequest(ministryId: string, profileId: string, accept: boolean): Promise<void>;
  /** Administrador: convite entra direto (false) ou precisa de aprovação (true). */
  setJoinRequiresApproval(ministryId: string, value: boolean): Promise<void>;
  /** Gera um código novo; o antigo deixa de funcionar. */
  rotateInviteCode(ministryId: string): Promise<string>;
  /** Integrantes cadastrados pelo nome (só líderes). */
  listPendingMembers(ministryId: string): Promise<PendingMember[]>;
  addPendingMember(ministryId: string, input: PendingMemberInput): Promise<PendingMember>;
  updatePendingMember(id: string, patch: Partial<PendingMemberInput>): Promise<void>;
  deletePendingMember(id: string): Promise<void>;
  markInviteSent(id: string): Promise<void>;
  /** Se algum líder cadastrou o meu e-mail, entra na equipe. Devolve quantas. */
  claimInvitesByEmail(): Promise<number>;
  /** Mostra para quem é o convite (funciona sem login). */
  peekInvite(code: string): Promise<InvitePeek | null>;

  // Sugestões de funções e novidades do app
  listMySuggestions(): Promise<FeatureSuggestion[]>;
  createSuggestion(title: string, details: string | null): Promise<void>;
  deleteSuggestion(id: string): Promise<void>;
  listAppUpdates(): Promise<AppUpdate[]>;
  /** Dono do Louvor Hub (não é o admin de um ministério). */
  isAppAdmin(): Promise<boolean>;
  adminListSuggestions(): Promise<FeatureSuggestion[]>;
  setSuggestionStatus(id: string, status: SuggestionStatus, note?: string | null): Promise<void>;
  /** Marca como adotada e publica a novidade. */
  adoptSuggestion(id: string, title: string, body: string): Promise<void>;
  /** Cria um ministério; quem cria vira administrador. */
  createMinistry(church: string, shortName: string): Promise<Ministry>;
  signOut(): Promise<void>;
  /** Exclui a conta e todos os dados pessoais (exigência das lojas / LGPD). */
  deleteAccount(): Promise<void>;

  getNotificationSettings(): Promise<NotificationSettings>;
  updateNotificationSettings(patch: Partial<NotificationSettings>): Promise<void>;
  savePushToken(token: string, platform: 'ios' | 'android' | 'web'): Promise<void>;
  removePushToken(token: string): Promise<void>;
  listNotifications(): Promise<AppNotification[]>;
  markNotificationsRead(ids?: string[]): Promise<void>;

  listRehearsals(ministryId: string): Promise<RehearsalSummary[]>;
  getRehearsal(id: string): Promise<Rehearsal>;
  createRehearsal(ministryId: string, input: NewRehearsal): Promise<Rehearsal>;

  listSetlist(rehearsalId: string): Promise<SetlistItem[]>;
  reorderSetlist(rehearsalId: string, orderedIds: string[]): Promise<void>;
  addToSetlist(rehearsalId: string, songId: string, key: string, tag?: string | null): Promise<void>;
  removeFromSetlist(id: string): Promise<void>;
  updateSetlistItem(id: string, patch: Partial<Pick<RehearsalSong, 'key' | 'tag'>>): Promise<void>;

  listRoster(rehearsalId: string): Promise<RosterItem[]>;
  setRoleStatus(roleId: string, status: PresenceStatus): Promise<void>;
  /** Coloca alguém (ou ninguém) numa vaga da escala. */
  assignSlot(roleId: string, who: SlotAssignee): Promise<void>;
  /** Abre mais uma vaga (ex.: outro back vocal), já com alguém se quiser. */
  addSlot(rehearsalId: string, role: RoleKey, who?: SlotAssignee): Promise<void>;
  removeSlot(roleId: string): Promise<void>;

  listSongs(ministryId: string): Promise<Song[]>;
  getSong(id: string): Promise<Song>;
  saveSong(id: string | null, ministryId: string, input: SongInput): Promise<Song>;
  /** Link temporário para tocar o áudio de referência. */
  getSongAudioUrl(path: string): Promise<string | null>;
  uploadSongAudio(song: Song, localUri: string): Promise<Song>;
  removeSongAudio(song: Song): Promise<Song>;
  setSongAudioOffset(songId: string, ms: number): Promise<void>;
  saveBeatMap(songId: string, map: BeatMap | null): Promise<void>;

  listMessages(rehearsalId: string): Promise<Message[]>;
  /** Mensagens não lidas por mim em todos os chats do ministério. */
  unreadCount(ministryId: string): Promise<number>;
  sendMessage(input: NewMessage): Promise<Message>;
  markRead(rehearsalId: string, messageIds: string[]): Promise<void>;
  subscribeChat(rehearsalId: string, onEvent: (e: ChatEvent) => void): () => void;
  setTyping(rehearsalId: string, typing: boolean): void;
}
