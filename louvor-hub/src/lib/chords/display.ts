import type { ChordLine, ChordSheet } from './chordpro';

/** Como a música aparece na tela. */
export type SongDisplayMode = 'full' | 'lyrics' | 'chords';

export const DISPLAY_MODE_LABEL: Record<SongDisplayMode, string> = {
  full: 'Cifra completa',
  lyrics: 'Só a letra',
  chords: 'Só os acordes',
};

export const DISPLAY_MODE_SHORT: Record<SongDisplayMode, string> = {
  full: 'Cifra',
  lyrics: 'Letra',
  chords: 'Acordes',
};

export const DISPLAY_MODE_HINT: Record<SongDisplayMode, string> = {
  full: 'Acordes em cima de cada sílaba da letra.',
  lyrics: 'Sem notas: ideal para quem canta.',
  chords: 'Sequência de acordes de cada linha, sem a letra.',
};

/** Padrão de fábrica: quem canta vê só a letra, o resto vê a cifra. */
export const DEFAULT_DISPLAY_BY_INSTRUMENT: Record<string, SongDisplayMode> = {
  Vocal: 'lyrics',
};

/**
 * Qual modo usar para esta pessoa.
 * Quem toca algum instrumento além de cantar usa o modo do instrumento (precisa dos acordes);
 * quem só canta usa o modo do Vocal.
 */
export function resolveDisplayMode(
  instruments: readonly string[],
  byInstrument: Record<string, SongDisplayMode>,
  viewAs: string | null,
): SongDisplayMode {
  const modeOf = (i: string) => byInstrument[i] ?? DEFAULT_DISPLAY_BY_INSTRUMENT[i] ?? 'full';
  if (viewAs) return modeOf(viewAs);
  if (instruments.length === 0) return 'full';
  const playing = instruments.filter((i) => i !== 'Vocal');
  if (playing.length === 0) return modeOf('Vocal');
  return modeOf(playing[0]);
}

/** Instrumento que define o modo (para mostrar "como Vocal", "como Baixo"…). */
export function displayInstrument(instruments: readonly string[], viewAs: string | null): string | null {
  if (viewAs) return viewAs;
  const playing = instruments.filter((i) => i !== 'Vocal');
  return playing[0] ?? (instruments.includes('Vocal') ? 'Vocal' : null);
}

const lyricText = (line: Extract<ChordLine, { kind: 'lyrics' }>) =>
  line.segments
    .map((s) => s.text)
    .join('')
    .replace(/\s+/g, ' ')
    .trim();

/** Adapta a cifra ao modo: tira acordes (letra) ou tira a letra (acordes). */
export function applyDisplayMode(sheet: ChordSheet, mode: SongDisplayMode): ChordSheet {
  if (mode === 'full') return sheet;
  const sections = sheet.sections
    .map((section) => {
      const lines: ChordLine[] = [];
      for (const line of section.lines) {
        if (line.kind === 'empty') {
          lines.push(line);
        } else if (mode === 'lyrics') {
          if (line.kind !== 'lyrics') continue;
          const text = lyricText(line);
          if (text) lines.push({ kind: 'lyrics', segments: [{ chord: null, text }] });
        } else {
          const chords = line.kind === 'chords' ? line.chords : line.segments.map((s) => s.chord).filter((c): c is string => !!c);
          if (chords.length) lines.push({ kind: 'chords', chords });
        }
      }
      while (lines.length && lines[lines.length - 1].kind === 'empty') lines.pop();
      return { ...section, lines };
    })
    .filter((s) => s.lines.some((l) => l.kind !== 'empty'));
  return { ...sheet, sections };
}
