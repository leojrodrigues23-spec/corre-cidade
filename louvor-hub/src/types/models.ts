/** Modelos de domínio (espelham as tabelas do Supabase, em camelCase). */

export type MemberRole = 'admin' | 'leader' | 'member';
export type PresenceStatus = 'pending' | 'confirmed' | 'declined';
export type MessageType = 'text' | 'audio' | 'image';

export type Ministry = {
  id: string;
  name: string; // "Ministério de Louvor"
  church: string; // "IB Nova Vida"
  shortName: string; // "Nova Vida"
  inviteCode: string;
  /** Quem usa o convite precisa da aprovação de um líder. */
  joinRequiresApproval: boolean;
};

/** Pedido de alguém para entrar no ministério (visto por líderes). */
export type JoinRequest = { profileId: string; fullName: string; avatarUrl: string | null; createdAt: string };
/** Meu pedido aguardando aprovação. */
export type PendingJoin = { ministryId: string; church: string; name: string; createdAt: string };
export type SuggestionStatus = 'new' | 'planned' | 'done' | 'declined';
export type FeatureSuggestion = {
  id: string;
  title: string;
  details: string | null;
  status: SuggestionStatus;
  adminNote: string | null;
  createdAt: string;
  /** Só na lista do administrador do app. */
  authorName?: string | null;
  church?: string | null;
};
/** Novidade publicada no app (pode ter vindo de uma sugestão). */
export type AppUpdate = { id: string; title: string; body: string; fromSuggestion: boolean; createdAt: string };
export type JoinResult = { status: 'joined' | 'pending'; ministryId: string; church: string; name: string };

export type Profile = {
  id: string;
  fullName: string;
  /** Nome exibido no chat ("Pr. André"). */
  displayName: string;
  avatarUrl: string | null;
  /** Chave de `avatarGradients` usada quando não há foto. */
  color: string;
  title: string | null; // "Líder de Louvor"
};

export type MinistryMember = {
  ministryId: string;
  profileId: string;
  role: MemberRole;
  instruments: string[];
};

export type SongCategory = 'Adoração' | 'Celebração' | 'Ministração' | 'Natal' | 'Ceia';

export type Song = {
  id: string;
  ministryId: string;
  title: string;
  artist: string;
  originalKey: string;
  /** Tom em que o ministério costuma tocar. */
  key: string;
  bpm: number | null;
  capo: number | null;
  category: SongCategory;
  youtubeUrl: string | null;
  durationSec: number | null;
  chordpro: string;
  timesPlayed: number;
  updatedAt: string;
};

export type Rehearsal = {
  id: string;
  ministryId: string;
  title: string; // "Ensaio · Culto de Domingo"
  serviceType: string; // "Culto de Domingo"
  startsAt: string; // ISO
  endsAt: string; // ISO
  location: string; // "Sala de Louvor"
  church: string; // "IB Nova Vida"
};

export type RehearsalSong = {
  id: string;
  rehearsalId: string;
  songId: string;
  position: number;
  /** Tom usado neste ensaio (pode diferir do tom da música). */
  key: string;
  tag: string | null; // Abertura, Nova, Ministração…
};

export type RoleKey = 'vocal_principal' | 'back_vocal' | 'guitarra' | 'violao' | 'baixo' | 'teclado' | 'bateria';

export type RehearsalRole = {
  id: string;
  rehearsalId: string;
  role: RoleKey;
  memberId: string | null;
  status: PresenceStatus;
};

export type Message = {
  id: string;
  rehearsalId: string;
  authorId: string;
  type: MessageType;
  content: string | null;
  mediaUrl: string | null;
  durationSec: number | null;
  /** Amplitudes 0–1 para desenhar a waveform do áudio. */
  waveform: number[] | null;
  createdAt: string;
  readBy: string[];
};

export type NotificationKind = 'new_rehearsal' | 'scheduled' | 'reminder' | 'chat' | 'join_request' | 'join_approved' | 'suggestion';

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  url: string | null;
  createdAt: string;
  readAt: string | null;
};

export type NotificationSettings = {
  rehearsalNotifications: boolean;
  reminderMinutes: number;
  chatNotifications: boolean;
};
