import { Platform } from 'react-native';

/** Abre só a BUSCA do Cifra Club (sem scraping nem importação de conteúdo). */
export const cifraClubSearchUrl = (title: string, artist: string) =>
  `https://www.cifraclub.com.br/?q=${encodeURIComponent(`${title} ${artist}`.trim())}`;

/** Domínio próprio do app (PWA). O endereço antigo, louvor-hub.expo.app, continua funcionando. */
export const PUBLIC_URL = 'https://louvorhub.app';

/** Endereço público do app: o domínio próprio (ou o endereço local, quando testando no computador). */
export const APP_URL =
  Platform.OS === 'web' && typeof window !== 'undefined' && /^(localhost|127\.|192\.168\.)/.test(window.location.hostname)
    ? window.location.origin
    : PUBLIC_URL;

/** Link de convite: abre o app no navegador (ou o app instalado) já com o código. */
export const inviteLink = (code: string) => `${APP_URL}/convite/${encodeURIComponent(code)}`;
