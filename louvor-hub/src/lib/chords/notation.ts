import type { ChordNotation } from '@/store/preferences';

import { parseChord } from './transpose';

const SOLFEGE: Record<string, string> = { C: 'Dó', D: 'Ré', E: 'Mi', F: 'Fá', G: 'Sol', A: 'Lá', B: 'Si' };

function noteToSolfege(note: string): string {
  return `${SOLFEGE[note[0]] ?? note[0]}${note.slice(1)}`;
}

/** Converte "D/F#" → "Ré/Fá#". Mantém qualidade (m, 7, sus…). */
export function chordToSolfege(chord: string): string {
  const p = parseChord(chord);
  if (!p) return chord;
  return `${noteToSolfege(p.root)}${p.quality}${p.bass ? `/${noteToSolfege(p.bass)}` : ''}`;
}

export function formatChord(chord: string, notation: ChordNotation): string {
  return notation === 'solfege' ? chordToSolfege(chord) : chord;
}

/** Formata um tom ("Bb", "F#m") na notação escolhida. */
export function formatKey(key: string, notation: ChordNotation): string {
  return formatChord(key, notation);
}
