import { Linking, Share } from 'react-native';

import type { Ministry, PendingMember } from '@/types/models';

import { inviteLink } from './links';

/** Mensagem do convite individual (vai pelo WhatsApp, e-mail ou compartilhar). */
export function personalInviteMessage(p: PendingMember, ministry: Ministry) {
  const first = p.name.trim().split(/\s+/)[0];
  const role = p.title ? ` como ${p.title.toLowerCase()}` : '';
  return (
    `Olá, ${first}! 🎶\n\n` +
    `Você foi cadastrado(a)${role} na equipe de louvor da ${ministry.church} no Louvor Hub, ` +
    `o app onde ficam os ensaios, a escala e as cifras.\n\n` +
    `Toque no link para entrar (você já entra na equipe com a sua função):\n${inviteLink(p.token)}\n\n` +
    `Pode criar a conta com e-mail e senha ou entrar com o Google.`
  );
}

/** "(11) 99999-0000" a partir de 5511999990000. */
export function formatPhone(digits: string | null) {
  if (!digits) return '';
  const d = digits.startsWith('55') && digits.length >= 12 ? digits.slice(2) : digits;
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `+${digits}`;
}

export const isValidEmail = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.trim());
export const isValidPhone = (p: string) => {
  const d = p.replace(/\D/g, '');
  return d.length >= 10 && d.length <= 15;
};

export async function sendByWhatsApp(p: PendingMember, ministry: Ministry) {
  const text = encodeURIComponent(personalInviteMessage(p, ministry));
  await Linking.openURL(p.phone ? `https://wa.me/${p.phone}?text=${text}` : `https://wa.me/?text=${text}`);
}

export async function sendByEmail(p: PendingMember, ministry: Ministry) {
  if (!p.email) return;
  const subject = encodeURIComponent(`Convite: equipe de louvor da ${ministry.church}`);
  const body = encodeURIComponent(personalInviteMessage(p, ministry));
  await Linking.openURL(`mailto:${p.email}?subject=${subject}&body=${body}`);
}

export async function shareInvite(p: PendingMember, ministry: Ministry) {
  await Share.share({ message: personalInviteMessage(p, ministry) });
}
