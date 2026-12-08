/**
 * Dados de exemplo iguais aos do protótipo (IB Nova Vida, Marcos Silva…).
 * As datas são relativas a "agora" para que o app sempre mostre ensaios futuros.
 *
 * Observação: as cifras de músicas de terceiros trazem só a progressão de acordes
 * (sem letra). A letra completa só existe em "Graça que Alcança", música fictícia do protótipo.
 */
import type {
  Message,
  Ministry,
  MinistryMember,
  Profile,
  Rehearsal,
  RehearsalRole,
  RehearsalSong,
  Song,
} from '@/types/models';

export const MINISTRY_ID = 'min-nova-vida';
export const ME_ID = 'u-marcos';

export const ministries: Ministry[] = [
  { id: MINISTRY_ID, name: 'Ministério de Louvor', church: 'IB Nova Vida', shortName: 'Nova Vida', inviteCode: 'NOVAVIDA-7K2', joinRequiresApproval: false },
];

export const profiles: Profile[] = [
  { id: ME_ID, fullName: 'Marcos Silva', displayName: 'Marcos Silva', avatarUrl: null, color: 'brand', title: 'Líder de Louvor' },
  { id: 'u-andre', fullName: 'André Souza', displayName: 'Pr. André', avatarUrl: null, color: 'cyan', title: 'Pastor' },
  { id: 'u-ana', fullName: 'Ana Beatriz', displayName: 'Ana Beatriz', avatarUrl: null, color: 'pink', title: null },
  { id: 'u-camila', fullName: 'Camila Rocha', displayName: 'Camila Rocha', avatarUrl: null, color: 'purple', title: null },
  { id: 'u-lucas', fullName: 'Lucas Mendes', displayName: 'Lucas Mendes', avatarUrl: null, color: 'blue', title: null },
  { id: 'u-rafael', fullName: 'Rafael Costa', displayName: 'Rafael Costa', avatarUrl: null, color: 'green', title: null },
  { id: 'u-debora', fullName: 'Débora Lima', displayName: 'Débora Lima', avatarUrl: null, color: 'orange', title: null },
  { id: 'u-thiago', fullName: 'Thiago Alves', displayName: 'Thiago Alves', avatarUrl: null, color: 'amber', title: null },
];

export const members: MinistryMember[] = [
  { ministryId: MINISTRY_ID, profileId: ME_ID, role: 'leader', instruments: ['Violão', 'Vocal'] },
  { ministryId: MINISTRY_ID, profileId: 'u-andre', role: 'admin', instruments: ['Vocal'] },
  { ministryId: MINISTRY_ID, profileId: 'u-ana', role: 'member', instruments: ['Vocal'] },
  { ministryId: MINISTRY_ID, profileId: 'u-camila', role: 'member', instruments: ['Vocal'] },
  { ministryId: MINISTRY_ID, profileId: 'u-lucas', role: 'member', instruments: ['Guitarra'] },
  { ministryId: MINISTRY_ID, profileId: 'u-rafael', role: 'member', instruments: ['Baixo'] },
  { ministryId: MINISTRY_ID, profileId: 'u-debora', role: 'member', instruments: ['Teclado'] },
  { ministryId: MINISTRY_ID, profileId: 'u-thiago', role: 'member', instruments: ['Bateria'] },
];

// ---------------------------------------------------------------------------
// Cifras (ChordPro)
// ---------------------------------------------------------------------------
const GRACA_QUE_ALCANCA = `{title: Graça que Alcança}
{artist: Ministério Nova Vida}
{key: G}

{c: Intro}
[G] [D/F#] [Em] [C]

{start_of_verse: Verso 1}
[G]Tua graça [D/F#]me encon[Em]trou
[C]No deserto [G]onde eu es[D]tava
[G]Teu amor [D/F#]me levan[Em]tou
[C]E a noite [D]se fez ma[G]nhã
{end_of_verse}

{start_of_chorus: Refrão}
[G]Graça que al[D]cança, a[Em]mor que não [C]falha
[G]Eu vou can[D]tar, eu vou can[C]tar
[Em]Tua bon[D]dade me se[C]gue
[G]Por toda a [D]minha vi[G]da
{end_of_chorus}

{start_of_verse: Verso 2}
[G]Quando o medo [D/F#]quis fi[Em]car
[C]Tua voz me [G]trouxe [D]calma
[G]Hoje eu sei [D/F#]onde es[Em]tou
[C]Teu abraço é [D]minha [G]casa
{end_of_verse}

{c: Final}
[C] [D] [G]`;

const progression = (key: string, intro: string, verse: string[], chorus: string[]) => `{key: ${key}}

{c: Intro}
${intro}

{start_of_verse: Verso}
${verse.join('\n')}
{end_of_verse}

{start_of_chorus: Refrão}
${chorus.join('\n')}
{end_of_chorus}

# Letra não cadastrada — toque em "Editar Cifra" para completar.`;

const iso = (date: Date) => date.toISOString();
const daysAgo = (n: number) => iso(new Date(Date.now() - n * 86_400_000));

export const songs: Song[] = [
  {
    id: 's-bondade',
    ministryId: MINISTRY_ID,
    title: 'Bondade de Deus',
    artist: 'Isaías Saad',
    originalKey: 'A',
    key: 'A',
    bpm: 68,
    capo: null,
    category: 'Adoração',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Bondade+de+Deus+Isa%C3%ADas+Saad',
    durationSec: 330,
    chordpro: progression('A', '[A] [E/G#] [F#m] [D]', ['[A] [E/G#] [F#m] [D]', '[A] [E] [D]'], ['[D] [A/C#] [E] [F#m]', '[D] [E] [A]']),
    timesPlayed: 31,
    updatedAt: daysAgo(3),
  },
  {
    id: 's-graca',
    ministryId: MINISTRY_ID,
    title: 'Graça que Alcança',
    artist: 'Ministério Nova Vida',
    originalKey: 'Bb',
    key: 'G',
    bpm: 72,
    capo: 2,
    category: 'Adoração',
    youtubeUrl: 'https://youtube.com/watch?v=graca-alcanca',
    durationSec: 292,
    chordpro: GRACA_QUE_ALCANCA,
    timesPlayed: 12,
    updatedAt: daysAgo(1),
  },
  {
    id: 's-ousado',
    ministryId: MINISTRY_ID,
    title: 'Ousado Amor',
    artist: 'Isaías Saad',
    originalKey: 'G',
    key: 'G',
    bpm: 74,
    capo: null,
    category: 'Adoração',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Ousado+Amor+Isa%C3%ADas+Saad',
    durationSec: 360,
    chordpro: progression('G', '[Em] [C] [G] [D]', ['[Em] [C] [G] [D]', '[Em] [C] [G] [D/F#]'], ['[C] [G] [D] [Em]', '[C] [G] [D]']),
    timesPlayed: 27,
    updatedAt: daysAgo(12),
  },
  {
    id: 's-raridade',
    ministryId: MINISTRY_ID,
    title: 'Raridade',
    artist: 'Anderson Freire',
    originalKey: 'C',
    key: 'C',
    bpm: 70,
    capo: null,
    category: 'Celebração',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Raridade+Anderson+Freire',
    durationSec: 300,
    chordpro: progression('C', '[C] [G/B] [Am] [F]', ['[C] [G/B] [Am] [F]', '[C] [G] [F]'], ['[F] [G] [Em] [Am]', '[F] [G] [C]']),
    timesPlayed: 9,
    updatedAt: daysAgo(40),
  },
  {
    id: 's-promessas',
    ministryId: MINISTRY_ID,
    title: 'Deus de Promessas',
    artist: 'Davi Sacer',
    originalKey: 'F',
    key: 'F',
    bpm: 128,
    capo: null,
    category: 'Celebração',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Deus+de+Promessas+Davi+Sacer',
    durationSec: 280,
    chordpro: progression('F', '[F] [C] [Dm] [Bb]', ['[F] [C/E] [Dm] [Bb]', '[F] [C] [Bb]'], ['[Bb] [C] [Dm] [F]', '[Bb] [C] [F]']),
    timesPlayed: 15,
    updatedAt: daysAgo(25),
  },
  {
    id: 's-lugar',
    ministryId: MINISTRY_ID,
    title: 'Lugar Secreto',
    artist: 'Gabriela Rocha',
    originalKey: 'B',
    key: 'B',
    bpm: 66,
    capo: null,
    category: 'Adoração',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Lugar+Secreto+Gabriela+Rocha',
    durationSec: 390,
    chordpro: progression('B', '[B] [F#/A#] [G#m] [E]', ['[B] [F#] [G#m] [E]', '[B] [F#/A#] [E]'], ['[E] [F#] [G#m] [B]', '[E] [F#] [B]']),
    timesPlayed: 22,
    updatedAt: daysAgo(8),
  },
  {
    id: 's-aquieta',
    ministryId: MINISTRY_ID,
    title: "Aquieta Minh'alma",
    artist: 'Ministério Zoe',
    originalKey: 'E',
    key: 'E',
    bpm: 64,
    capo: null,
    category: 'Ministração',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Aquieta+Minh%27alma+Minist%C3%A9rio+Zoe',
    durationSec: 420,
    chordpro: progression('E', '[E] [B/D#] [C#m] [A]', ['[E] [B] [C#m] [A]', '[E] [B/D#] [A]'], ['[A] [B] [C#m] [E]', '[A] [B] [E]']),
    timesPlayed: 18,
    updatedAt: daysAgo(5),
  },
  {
    id: 's-atraiu',
    ministryId: MINISTRY_ID,
    title: 'Me Atraiu',
    artist: 'Gabriela Rocha',
    originalKey: 'D',
    key: 'D',
    bpm: 70,
    capo: null,
    category: 'Adoração',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Me+Atraiu+Gabriela+Rocha',
    durationSec: 330,
    chordpro: progression('D', '[D] [A/C#] [Bm] [G]', ['[D] [A] [Bm] [G]', '[D] [A/C#] [G]'], ['[G] [A] [Bm] [D]', '[G] [A] [D]']),
    timesPlayed: 20,
    updatedAt: daysAgo(15),
  },
  {
    id: 's-noite-feliz',
    ministryId: MINISTRY_ID,
    title: 'Noite Feliz',
    artist: 'Tradicional',
    originalKey: 'C',
    key: 'C',
    bpm: 60,
    capo: null,
    category: 'Natal',
    youtubeUrl: null,
    durationSec: 200,
    chordpro: progression('C', '[C] [G7] [C]', ['[C] [G7] [C]', '[F] [C] [F] [C]'], ['[G7] [C] [Am]', '[C] [G7] [C]']),
    timesPlayed: 6,
    updatedAt: daysAgo(2),
  },
  {
    id: 's-vinde-fieis',
    ministryId: MINISTRY_ID,
    title: 'Ó Vinde, Fiéis',
    artist: 'Tradicional',
    originalKey: 'G',
    key: 'G',
    bpm: 92,
    capo: null,
    category: 'Natal',
    youtubeUrl: null,
    durationSec: 210,
    chordpro: progression('G', '[G] [D] [G]', ['[G] [D/F#] [G] [C]', '[G] [D] [G]'], ['[G] [C] [D] [G]', '[C] [D7] [G]']),
    timesPlayed: 4,
    updatedAt: daysAgo(2),
  },
  {
    id: 's-ceia',
    ministryId: MINISTRY_ID,
    title: 'Em Memória de Ti',
    artist: 'Ministério Nova Vida',
    originalKey: 'D',
    key: 'D',
    bpm: 62,
    capo: null,
    category: 'Ceia',
    youtubeUrl: null,
    durationSec: 260,
    chordpro: `{key: D}

{start_of_verse: Verso}
[D]Partimos o [A/C#]pão, lembra[Bm]mos de Ti
[G]Teu corpo entre[D]gue por a[A]mor
{end_of_verse}

{start_of_chorus: Refrão}
[G]Até que Tu [D]venhas
[Em]Nós vamos lem[A]brar
{end_of_chorus}`,
    timesPlayed: 3,
    updatedAt: daysAgo(30),
  },
];

// ---------------------------------------------------------------------------
// Ensaios — datas relativas
// ---------------------------------------------------------------------------
/** Próximo dia da semana (0 = domingo) a partir de `minDays` dias. */
function nextWeekday(weekday: number, minDays: number, hour: number, minute = 0): Date {
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate() + minDays, hour, minute);
  while (base.getDay() !== weekday) base.setDate(base.getDate() + 1);
  return base;
}
const plusHours = (x: Date, h: number) => new Date(x.getTime() + h * 3_600_000);

const daysUntil = (x: Date) => Math.round((x.getTime() - Date.now()) / 86_400_000);
const r1Start = nextWeekday(6, 2, 19, 30); // próximo sábado (a partir de 2 dias)
const r2Start = nextWeekday(3, daysUntil(r1Start) + 1, 20, 0); // quarta seguinte
const r3Start = nextWeekday(6, daysUntil(r2Start) + 1, 19, 0); // sábado seguinte
const r4Start = nextWeekday(6, daysUntil(r3Start) + 2, 18, 0); // sábado depois

export const rehearsals: Rehearsal[] = [
  {
    id: 'r-domingo',
    ministryId: MINISTRY_ID,
    title: 'Ensaio · Culto de Domingo',
    serviceType: 'Culto de Domingo',
    startsAt: iso(r1Start),
    endsAt: iso(plusHours(r1Start, 2)),
    location: 'Sala de Louvor',
    church: 'IB Nova Vida',
  },
  {
    id: 'r-geral',
    ministryId: MINISTRY_ID,
    title: 'Ensaio Geral',
    serviceType: 'Ensaio Geral',
    startsAt: iso(r2Start),
    endsAt: iso(plusHours(r2Start, 2)),
    location: 'Sala de Louvor',
    church: 'IB Nova Vida',
  },
  {
    id: 'r-ceia',
    ministryId: MINISTRY_ID,
    title: 'Culto de Santa Ceia',
    serviceType: 'Culto de Santa Ceia',
    startsAt: iso(r3Start),
    endsAt: iso(plusHours(r3Start, 2)),
    location: 'Templo',
    church: 'IB Nova Vida',
  },
  {
    id: 'r-natal',
    ministryId: MINISTRY_ID,
    title: 'Cantata de Natal',
    serviceType: 'Cantata de Natal',
    startsAt: iso(r4Start),
    endsAt: iso(plusHours(r4Start, 3)),
    location: 'Templo',
    church: 'IB Nova Vida',
  },
];

export const rehearsalSongs: RehearsalSong[] = [
  { id: 'rs-1', rehearsalId: 'r-domingo', songId: 's-bondade', position: 1, key: 'A', tag: 'Abertura' },
  { id: 'rs-2', rehearsalId: 'r-domingo', songId: 's-ousado', position: 2, key: 'G', tag: null },
  { id: 'rs-3', rehearsalId: 'r-domingo', songId: 's-graca', position: 3, key: 'G', tag: 'Nova' },
  { id: 'rs-4', rehearsalId: 'r-domingo', songId: 's-lugar', position: 4, key: 'B', tag: null },
  { id: 'rs-5', rehearsalId: 'r-domingo', songId: 's-aquieta', position: 5, key: 'E', tag: 'Ministração' },
  { id: 'rs-6', rehearsalId: 'r-domingo', songId: 's-atraiu', position: 6, key: 'D', tag: null },
  { id: 'rs-7', rehearsalId: 'r-geral', songId: 's-promessas', position: 1, key: 'F', tag: 'Abertura' },
  { id: 'rs-8', rehearsalId: 'r-geral', songId: 's-raridade', position: 2, key: 'C', tag: null },
  { id: 'rs-9', rehearsalId: 'r-ceia', songId: 's-ceia', position: 1, key: 'D', tag: 'Ceia' },
  { id: 'rs-10', rehearsalId: 'r-ceia', songId: 's-graca', position: 2, key: 'A', tag: null },
  { id: 'rs-11', rehearsalId: 'r-natal', songId: 's-noite-feliz', position: 1, key: 'C', tag: 'Abertura' },
  { id: 'rs-12', rehearsalId: 'r-natal', songId: 's-vinde-fieis', position: 2, key: 'G', tag: null },
];

export const rehearsalRoles: RehearsalRole[] = [
  // Culto de Domingo — igual ao protótipo
  { id: 'rr-1', rehearsalId: 'r-domingo', role: 'vocal_principal', memberId: 'u-ana', status: 'confirmed' },
  { id: 'rr-2', rehearsalId: 'r-domingo', role: 'back_vocal', memberId: 'u-camila', status: 'pending' },
  { id: 'rr-3', rehearsalId: 'r-domingo', role: 'guitarra', memberId: 'u-lucas', status: 'confirmed' },
  { id: 'rr-4', rehearsalId: 'r-domingo', role: 'violao', memberId: null, status: 'pending' },
  { id: 'rr-5', rehearsalId: 'r-domingo', role: 'baixo', memberId: 'u-rafael', status: 'confirmed' },
  { id: 'rr-6', rehearsalId: 'r-domingo', role: 'teclado', memberId: 'u-debora', status: 'pending' },
  { id: 'rr-7', rehearsalId: 'r-domingo', role: 'bateria', memberId: 'u-thiago', status: 'confirmed' },
  // Ensaio Geral — Marcos confirmado
  { id: 'rr-8', rehearsalId: 'r-geral', role: 'vocal_principal', memberId: 'u-ana', status: 'confirmed' },
  { id: 'rr-9', rehearsalId: 'r-geral', role: 'violao', memberId: ME_ID, status: 'confirmed' },
  { id: 'rr-10', rehearsalId: 'r-geral', role: 'bateria', memberId: 'u-thiago', status: 'pending' },
  // Santa Ceia — Marcos pendente
  { id: 'rr-11', rehearsalId: 'r-ceia', role: 'vocal_principal', memberId: ME_ID, status: 'pending' },
  { id: 'rr-12', rehearsalId: 'r-ceia', role: 'teclado', memberId: 'u-debora', status: 'confirmed' },
  // Cantata — Marcos pendente
  { id: 'rr-13', rehearsalId: 'r-natal', role: 'violao', memberId: ME_ID, status: 'pending' },
  { id: 'rr-14', rehearsalId: 'r-natal', role: 'back_vocal', memberId: 'u-camila', status: 'confirmed' },
];

// ---------------------------------------------------------------------------
// Chat
// ---------------------------------------------------------------------------
/** Hoje às hh:mm — ou ontem, se esse horário ainda não chegou. */
const todayAt = (h: number, m: number) => {
  const x = new Date();
  const beforeChat = x.getHours() < 18 || (x.getHours() === 18 && x.getMinutes() < 30);
  if (beforeChat) x.setDate(x.getDate() - 1);
  x.setHours(h, m, 0, 0);
  return iso(x);
};

/** Gera uma waveform determinística (0–1) para áudios de exemplo. */
export function fakeWaveform(seed: number, bars = 32): number[] {
  return Array.from({ length: bars }, (_, i) => {
    const v = Math.abs(Math.sin(seed * 7.3 + i * 1.7) * 0.6 + Math.sin(i * 0.55 + seed) * 0.4);
    return Math.round((0.25 + v * 0.75) * 100) / 100;
  });
}

export const MOCK_STAGE_IMAGE = 'mock://palco';

export const messages: Message[] = [
  {
    id: 'm-1',
    rehearsalId: 'r-domingo',
    authorId: 'u-andre',
    type: 'text',
    content: 'Pessoal, ensaio confirmado para sábado às 19h30. Cheguem 15 min antes pra passar o som.',
    mediaUrl: null,
    durationSec: null,
    waveform: null,
    createdAt: todayAt(18, 2),
    readBy: [ME_ID, 'u-ana', 'u-lucas'],
  },
  {
    id: 'm-2',
    rehearsalId: 'r-domingo',
    authorId: 'u-ana',
    type: 'audio',
    content: null,
    mediaUrl: null,
    durationSec: 42,
    waveform: fakeWaveform(2),
    createdAt: todayAt(18, 6),
    readBy: [ME_ID, 'u-andre'],
  },
  {
    id: 'm-3',
    rehearsalId: 'r-domingo',
    authorId: ME_ID,
    type: 'text',
    content: 'Show! Já subi a cifra de **Graça que Alcança** no tom de G.',
    mediaUrl: null,
    durationSec: null,
    waveform: null,
    createdAt: todayAt(18, 10),
    readBy: ['u-andre', 'u-ana', 'u-lucas'],
  },
  {
    id: 'm-4',
    rehearsalId: 'r-domingo',
    authorId: 'u-lucas',
    type: 'image',
    content: 'Palco montado e pedaleira pronta pro ensaio!',
    mediaUrl: MOCK_STAGE_IMAGE,
    durationSec: null,
    waveform: null,
    createdAt: todayAt(18, 15),
    readBy: [ME_ID],
  },
  {
    id: 'm-5',
    rehearsalId: 'r-domingo',
    authorId: ME_ID,
    type: 'audio',
    content: null,
    mediaUrl: null,
    durationSec: 18,
    waveform: fakeWaveform(5),
    createdAt: todayAt(18, 19),
    readBy: ['u-lucas'],
  },
  {
    id: 'm-6',
    rehearsalId: 'r-geral',
    authorId: 'u-thiago',
    type: 'text',
    content: 'Alguém tem a versão ao vivo de Deus de Promessas pra mandar aqui?',
    mediaUrl: null,
    durationSec: null,
    waveform: null,
    createdAt: daysAgo(1),
    readBy: [],
  },
  {
    id: 'm-7',
    rehearsalId: 'r-geral',
    authorId: 'u-rafael',
    type: 'text',
    content: 'Mando sim! Vou separar o link.',
    mediaUrl: null,
    durationSec: null,
    waveform: null,
    createdAt: daysAgo(1),
    readBy: [],
  },
  {
    id: 'm-8',
    rehearsalId: 'r-ceia',
    authorId: 'u-debora',
    type: 'text',
    content: 'Para a Ceia, que tal começarmos com Em Memória de Ti mais suave no teclado?',
    mediaUrl: null,
    durationSec: null,
    waveform: null,
    createdAt: daysAgo(0.2),
    readBy: [],
  },
];

/** IDs online em cada chat (Realtime Presence no app real). */
export const onlineByRehearsal: Record<string, string[]> = {
  'r-domingo': [ME_ID, 'u-andre', 'u-ana', 'u-lucas', 'u-rafael'],
  'r-geral': [ME_ID, 'u-thiago'],
};
