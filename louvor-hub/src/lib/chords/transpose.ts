/**
 * Transposição de acordes — funções puras.
 *
 * Suporta: sustenido/bemol (# b ♯ ♭), menor, 7, maj7, sus2/sus4, add9, dim, aug,
 * extensões entre parênteses e acordes com baixo (D/F#).
 */

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;
/** Grafia neutra (sem tom definido): a mais comum em cifras brasileiras. */
const NEUTRAL_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'] as const;

const MAJOR_KEY_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;
const MINOR_KEY_NAMES = ['Cm', 'C#m', 'Dm', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm'] as const;

/** Tons cuja armadura usa bemóis. */
const FLAT_KEYS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm', 'Abm']);
/** Tons cuja armadura usa sustenidos. */
const SHARP_KEYS = new Set(['G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'Em', 'Bm', 'F#m', 'C#m', 'G#m', 'D#m', 'A#m']);

const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const NOTE_RE = /^([A-G])([#b♯♭]{0,2})/;
// raiz + resto, com baixo opcional ao final (/F#)
const CHORD_RE = /^([A-G](?:[#b♯♭]{0,2}))(.*?)(?:\/([A-G](?:[#b♯♭]{0,2})))?$/;

const mod12 = (n: number) => ((n % 12) + 12) % 12;

function normalizeAccidentals(s: string): string {
  return s.replace(/♯/g, '#').replace(/♭/g, 'b');
}

/** Converte uma nota (C, C#, Db, E♭…) para classe de altura 0–11. Retorna null se inválida. */
export function noteToPitchClass(note: string): number | null {
  const m = NOTE_RE.exec(normalizeAccidentals(note.trim()));
  if (!m || m[0].length !== normalizeAccidentals(note.trim()).length) return null;
  let pc = LETTER_PC[m[1]];
  for (const acc of m[2]) pc += acc === '#' ? 1 : -1;
  return mod12(pc);
}

export type Spelling = 'sharp' | 'flat' | 'neutral';

/** Decide a grafia (sustenido/bemol) a partir de um tom, ex.: "F" → flat, "E" → sharp. */
export function spellingForKey(key?: string | null): Spelling {
  if (!key) return 'neutral';
  const k = normalizeKey(key);
  if (!k) return 'neutral';
  if (FLAT_KEYS.has(k)) return 'flat';
  if (SHARP_KEYS.has(k)) return 'sharp';
  return 'neutral'; // C e Am
}

export function pitchClassToNote(pc: number, spelling: Spelling = 'neutral'): string {
  const table = spelling === 'flat' ? FLAT_NAMES : spelling === 'sharp' ? SHARP_NAMES : NEUTRAL_NAMES;
  return table[mod12(pc)];
}

function transposeNote(note: string, semitones: number, spelling: Spelling): string {
  const pc = noteToPitchClass(note);
  if (pc === null) return note;
  return pitchClassToNote(pc + semitones, spelling);
}

export type ParsedChord = { root: string; quality: string; bass: string | null };

/** Separa um acorde em raiz, qualidade e baixo. Retorna null se não for acorde. */
export function parseChord(chord: string): ParsedChord | null {
  const c = normalizeAccidentals(chord.trim());
  const m = CHORD_RE.exec(c);
  if (!m) return null;
  const [, root, quality, bass] = m;
  // a qualidade não pode começar com outro acidente nem conter espaços
  if (/\s/.test(quality)) return null;
  return { root, quality, bass: bass ?? null };
}

export function isChord(token: string): boolean {
  return parseChord(token) !== null;
}

/**
 * Transpõe um acorde em N semitons.
 * @param chord       acorde original, ex.: "D/F#", "Bbmaj7", "C#m7(b5)"
 * @param semitones   quantidade de semitons (positiva ou negativa)
 * @param targetKey   tom de destino (já transposto) — define sustenido ou bemol.
 *                    Sem tom, usa a grafia mais comum (C#, Eb, F#, G#, Bb).
 */
export function transpose(chord: string, semitones: number, targetKey?: string | null): string {
  const parsed = parseChord(chord);
  if (!parsed) return chord;
  let spelling = spellingForKey(targetKey);
  const shift = mod12(Math.trunc(semitones));
  let root = transposeNote(parsed.root, shift, spelling);
  if (spelling === 'neutral') {
    // Sem tom definido (ou tom de C/Am): usa a armadura do próprio acorde
    // para grafar raiz e baixo de forma coerente (B/D#, Cm7/Bb).
    const isMinor = /^m(?!aj)/.test(parsed.quality);
    const own = spellingForKey(root + (isMinor ? 'm' : ''));
    if (own !== 'neutral') {
      spelling = own;
      root = transposeNote(parsed.root, shift, spelling);
    }
  }
  const bass = parsed.bass ? `/${transposeNote(parsed.bass, shift, spelling)}` : '';
  return `${root}${parsed.quality}${bass}`;
}

/** Normaliza um nome de tom ("bb", "F#M", "Lá") → "Bb", "F#m". Retorna null se inválido. */
export function normalizeKey(key: string): string | null {
  const k = normalizeAccidentals(key.trim());
  const m = /^([A-Ga-g])([#b]?)(m|min|-)?$/.exec(k);
  if (!m) return null;
  const minor = Boolean(m[3]);
  return `${m[1].toUpperCase()}${m[2]}${minor ? 'm' : ''}`;
}

export function isMinorKey(key: string): boolean {
  return /m$/.test(normalizeKey(key) ?? '');
}

/** Transpõe um tom (ex.: "G" +3 → "Bb", "Em" +1 → "Fm") usando a grafia convencional de tons. */
export function transposeKey(key: string, semitones: number): string {
  const k = normalizeKey(key);
  if (!k) return key;
  const minor = k.endsWith('m');
  const pc = noteToPitchClass(minor ? k.slice(0, -1) : k);
  if (pc === null) return key;
  const names = minor ? MINOR_KEY_NAMES : MAJOR_KEY_NAMES;
  return names[mod12(pc + semitones)];
}

/** Distância em semitons (0–11) de um tom para outro. */
export function semitonesBetween(fromKey: string, toKey: string): number {
  const a = noteToPitchClass((normalizeKey(fromKey) ?? fromKey).replace(/m$/, ''));
  const b = noteToPitchClass((normalizeKey(toKey) ?? toKey).replace(/m$/, ''));
  if (a === null || b === null) return 0;
  return mod12(b - a);
}

/** Lista dos 12 tons (maiores ou menores) para seletores. */
export function allKeys(minor = false): readonly string[] {
  return minor ? MINOR_KEY_NAMES : MAJOR_KEY_NAMES;
}
