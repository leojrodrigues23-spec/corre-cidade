import { Drum, Guitar, Mic, MicVocal, Piano, type LucideIcon } from 'lucide-react-native';

import type { MemberRole, PresenceStatus, RoleKey } from '@/types/models';

export const ROLE_ORDER: RoleKey[] = ['vocal_principal', 'back_vocal', 'guitarra', 'violao', 'baixo', 'teclado', 'bateria'];

export const ROLE_META: Record<RoleKey, { label: string; icon: LucideIcon; instrument: string }> = {
  vocal_principal: { label: 'Vocal Principal', icon: Mic, instrument: 'Vocal' },
  back_vocal: { label: 'Back Vocal', icon: MicVocal, instrument: 'Vocal' },
  guitarra: { label: 'Guitarra', icon: Guitar, instrument: 'Guitarra' },
  violao: { label: 'Violão', icon: Guitar, instrument: 'Violão' },
  baixo: { label: 'Baixo', icon: Guitar, instrument: 'Baixo' },
  teclado: { label: 'Teclado', icon: Piano, instrument: 'Teclado' },
  bateria: { label: 'Bateria', icon: Drum, instrument: 'Bateria' },
};

export const INSTRUMENTS = ['Vocal', 'Violão', 'Guitarra', 'Baixo', 'Teclado', 'Bateria', 'Percussão', 'Sopro'];

export const MEMBER_ROLE_LABEL: Record<MemberRole, string> = {
  admin: 'Administrador',
  leader: 'Líder',
  member: 'Membro',
};

export const STATUS_LABEL: Record<PresenceStatus, string> = {
  pending: 'Pendente',
  confirmed: 'Confirmado',
  declined: 'Recusado',
};

export const canManage = (role: MemberRole | null | undefined) => role === 'admin' || role === 'leader';
