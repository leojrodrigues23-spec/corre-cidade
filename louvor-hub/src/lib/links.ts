import { Platform } from 'react-native';

/** Abre só a BUSCA do Cifra Club (sem scraping nem importação de conteúdo). */
export const cifraClubSearchUrl = (title: string, artist: string) =>
  `https://www.cifraclub.com.br/?q=${encodeURIComponent(`${title} ${artist}`.trim())}`;

/** Endereço público do app (PWA). */
export const APP_URL =
  Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : 'https://louvor-hub.expo.app';

/** Link de convite: abre o app no navegador (ou o app instalado) já com o código. */
export const inviteLink = (code: string) => `${APP_URL}/convite/${encodeURIComponent(code)}`;
