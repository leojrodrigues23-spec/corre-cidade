/** Abre só a BUSCA do Cifra Club (sem scraping nem importação de conteúdo). */
export const cifraClubSearchUrl = (title: string, artist: string) =>
  `https://www.cifraclub.com.br/?q=${encodeURIComponent(`${title} ${artist}`.trim())}`;

/** Link de convite do ministério (deep link do app). */
export const inviteLink = (code: string) => `louvorhub://convite/${encodeURIComponent(code)}`;
