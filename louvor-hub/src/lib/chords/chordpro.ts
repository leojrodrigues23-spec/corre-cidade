/**
 * Parser ChordPro simplificado.
 *
 *   {title: Graça que Alcança}
 *   {start_of_verse: Verso 1}
 *   [G]Tua graça [D/F#]me encon[Em]trou
 *   {end_of_verse}
 *   {c: Intro}
 *   [G] [D/F#] [Em] [C]
 */
import { transpose } from './transpose';

export type ChordSegment = { chord: string | null; text: string };

export type ChordLine =
  | { kind: 'lyrics'; segments: ChordSegment[] }
  | { kind: 'chords'; chords: string[] }
  | { kind: 'empty' };

export type SectionKind = 'intro' | 'verse' | 'prechorus' | 'chorus' | 'bridge' | 'outro' | 'other';

export type ChordSection = { label: string | null; kind: SectionKind; lines: ChordLine[] };

export type ChordSheet = {
  meta: Record<string, string>;
  sections: ChordSection[];
};

const META_ALIASES: Record<string, string> = {
  t: 'title',
  title: 'title',
  st: 'artist',
  subtitle: 'artist',
  artist: 'artist',
  key: 'key',
  capo: 'capo',
  tempo: 'tempo',
  bpm: 'tempo',
};

const SECTION_START: Record<string, SectionKind> = {
  sov: 'verse',
  start_of_verse: 'verse',
  soc: 'chorus',
  start_of_chorus: 'chorus',
  sob: 'bridge',
  start_of_bridge: 'bridge',
  start_of_intro: 'intro',
  start_of_outro: 'outro',
  start_of_prechorus: 'prechorus',
};

const DEFAULT_LABEL: Record<SectionKind, string | null> = {
  intro: 'Intro',
  verse: 'Verso',
  prechorus: 'Pré-refrão',
  chorus: 'Refrão',
  bridge: 'Ponte',
  outro: 'Final',
  other: null,
};

export function sectionKindFromLabel(label: string): SectionKind {
  const l = label
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
  if (l.startsWith('intro')) return 'intro';
  if (l.startsWith('pre')) return 'prechorus';
  if (l.startsWith('refrao') || l.startsWith('coro') || l.startsWith('chorus')) return 'chorus';
  if (l.startsWith('ponte') || l.startsWith('bridge')) return 'bridge';
  if (l.startsWith('final') || l.startsWith('outro')) return 'outro';
  if (l.startsWith('verso') || l.startsWith('estrofe') || l.startsWith('parte')) return 'verse';
  return 'other';
}

/** Divide uma linha "[G]Tua graça [D/F#]me" em segmentos acorde+texto. */
export function parseLine(line: string): ChordLine {
  if (line.trim() === '') return { kind: 'empty' };
  const segments: ChordSegment[] = [];
  const re = /\[([^\]]*)\]/g;
  let last = 0;
  let pendingChord: string | null = null;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    const text = line.slice(last, m.index);
    if (text || pendingChord !== null) segments.push({ chord: pendingChord, text });
    pendingChord = m[1].trim() || null;
    last = m.index + m[0].length;
  }
  const tail = line.slice(last);
  if (tail || pendingChord !== null) segments.push({ chord: pendingChord, text: tail });

  const hasLyrics = segments.some((s) => s.text.trim() !== '');
  if (!hasLyrics) {
    return { kind: 'chords', chords: segments.map((s) => s.chord).filter((c): c is string => !!c) };
  }
  return { kind: 'lyrics', segments };
}

export function parseChordPro(source: string): ChordSheet {
  const meta: Record<string, string> = {};
  const sections: ChordSection[] = [];
  let current: ChordSection | null = null;

  const open = (label: string | null, kind: SectionKind) => {
    current = { label, kind, lines: [] };
    sections.push(current);
  };
  const close = () => {
    current = null;
  };

  for (const raw of source.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.replace(/\s+$/, '');
    if (line.trim().startsWith('#')) continue; // comentário ChordPro

    const directive = /^\s*\{\s*([a-zA-Z_]+)\s*(?::\s*(.*?))?\s*\}\s*$/.exec(line);
    if (directive) {
      const name = directive[1].toLowerCase();
      const value = directive[2] ?? '';
      if (META_ALIASES[name]) {
        meta[META_ALIASES[name]] = value;
      } else if (SECTION_START[name]) {
        const kind = SECTION_START[name];
        open(value || DEFAULT_LABEL[kind], kind);
      } else if (name.startsWith('end_of_') || ['eov', 'eoc', 'eob'].includes(name)) {
        close();
      } else if (name === 'c' || name === 'comment' || name === 'ci' || name === 'section') {
        open(value || null, sectionKindFromLabel(value));
      } else {
        meta[name] = value;
      }
      continue;
    }

    const parsed = parseLine(line);
    if (parsed.kind === 'empty') {
      // linha em branco fecha uma seção aberta por {c:}, mantém blocos {start_of_…}
      const cur = current as ChordSection | null;
      if (cur && cur.lines.length > 0) cur.lines.push(parsed);
      continue;
    }
    if (!current) open(null, 'other');
    (current as unknown as ChordSection).lines.push(parsed);
  }

  // remove linhas vazias no fim de cada seção
  for (const s of sections) {
    while (s.lines.length && s.lines[s.lines.length - 1].kind === 'empty') s.lines.pop();
  }
  return { meta, sections: sections.filter((s) => s.lines.length > 0 || s.label) };
}

/** Transpõe todos os acordes de uma cifra já parseada. */
export function transposeSheet(sheet: ChordSheet, semitones: number, targetKey?: string | null): ChordSheet {
  if (!semitones) return sheet;
  const t = (c: string) => transpose(c, semitones, targetKey);
  return {
    meta: { ...sheet.meta, ...(targetKey ? { key: targetKey } : {}) },
    sections: sheet.sections.map((s) => ({
      ...s,
      lines: s.lines.map((l): ChordLine => {
        if (l.kind === 'chords') return { kind: 'chords', chords: l.chords.map(t) };
        if (l.kind === 'lyrics')
          return { kind: 'lyrics', segments: l.segments.map((seg) => ({ ...seg, chord: seg.chord ? t(seg.chord) : null })) };
        return l;
      }),
    })),
  };
}

/** Transpõe o texto ChordPro bruto (útil para salvar uma versão em outro tom). */
export function transposeChordProText(source: string, semitones: number, targetKey?: string | null): string {
  return source.replace(/\[([^\]]+)\]/g, (_, c: string) => `[${transpose(c.trim(), semitones, targetKey)}]`);
}

/**
 * Agrupa os segmentos de uma linha em "palavras" para quebrar a linha só entre palavras,
 * mantendo cada acorde exatamente sobre a sílaba em que foi escrito.
 */
export type WordPiece = { chord: string | null; text: string };
export function groupIntoWords(segments: ChordSegment[]): WordPiece[][] {
  const words: WordPiece[][] = [];
  let currentWord: WordPiece[] = [];
  let startNew = true;

  for (const seg of segments) {
    // quebra o texto mantendo o espaço ao final de cada pedaço
    const parts = seg.text.match(/[^\s]+\s*|\s+/g) ?? [''];
    parts.forEach((part, i) => {
      const piece: WordPiece = { chord: i === 0 ? seg.chord : null, text: part };
      if (startNew || /^\s/.test(part)) {
        if (currentWord.length) words.push(currentWord);
        currentWord = [piece];
      } else {
        currentWord.push(piece);
      }
      startNew = /\s$/.test(part);
    });
  }
  if (currentWord.length) words.push(currentWord);
  return words;
}
