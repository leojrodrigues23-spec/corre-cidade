/** Instrumentos do afinador: quantas cordas cada um pode ter e as afinações mais usadas. */
import { midiToFreq, noteToMidi } from './pitch';

export type Tuning = { key: string; label: string; notes: string[] };
export type StringSet = { strings: number; tunings: Tuning[] };
export type TunerInstrument = { key: string; label: string; sets: StringSet[] };

const down = (notes: string[], semis: number) => notes.map((n) => noteToMidi(n) - semis);

/** Converte números MIDI de volta para nomes ("E2"). Usa sustenidos. */
const names = (midis: number[]) => {
  const N = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  return midis.map((m) => `${N[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`);
};
const halfDown = (key: string, notes: string[]): Tuning => ({ key, label: 'Meio tom abaixo', notes: names(down(notes, 1)) });
const wholeDown = (key: string, notes: string[]): Tuning => ({ key, label: 'Um tom abaixo', notes: names(down(notes, 2)) });

const GUITAR6 = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];
const GUITAR7 = ['B1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'];
const GUITAR8 = ['F#1', 'B1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'];
const BASS4 = ['E1', 'A1', 'D2', 'G2'];
const BASS5 = ['B0', 'E1', 'A1', 'D2', 'G2'];
const BASS6 = ['B0', 'E1', 'A1', 'D2', 'G2', 'C3'];

export const TUNER_INSTRUMENTS: TunerInstrument[] = [
  {
    key: 'violao',
    label: 'Violão',
    sets: [
      {
        strings: 6,
        tunings: [
          { key: 'padrao', label: 'Padrão', notes: GUITAR6 },
          halfDown('meio', GUITAR6),
          wholeDown('tom', GUITAR6),
          { key: 'dropd', label: 'Drop D', notes: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
          { key: 'dadgad', label: 'DADGAD', notes: ['D2', 'A2', 'D3', 'G3', 'A3', 'D4'] },
        ],
      },
      {
        strings: 7,
        tunings: [
          { key: 'padrao', label: 'Padrão (Si)', notes: GUITAR7 },
          { key: 'do', label: '7ª em Dó (choro)', notes: ['C2', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
          halfDown('meio', GUITAR7),
        ],
      },
      { strings: 12, tunings: [{ key: 'padrao', label: 'Padrão (afine pelo par grave)', notes: GUITAR6 }] },
    ],
  },
  {
    key: 'guitarra',
    label: 'Guitarra',
    sets: [
      {
        strings: 6,
        tunings: [
          { key: 'padrao', label: 'Padrão', notes: GUITAR6 },
          halfDown('meio', GUITAR6),
          wholeDown('tom', GUITAR6),
          { key: 'dropd', label: 'Drop D', notes: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
          { key: 'dropc', label: 'Drop C', notes: ['C2', 'G2', 'C3', 'F3', 'A3', 'D4'] },
        ],
      },
      {
        strings: 7,
        tunings: [
          { key: 'padrao', label: 'Padrão (Si)', notes: GUITAR7 },
          halfDown('meio', GUITAR7),
          { key: 'dropa', label: 'Drop A', notes: ['A1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
        ],
      },
      { strings: 8, tunings: [{ key: 'padrao', label: 'Padrão (Fá#)', notes: GUITAR8 }, halfDown('meio', GUITAR8)] },
    ],
  },
  {
    key: 'baixo',
    label: 'Baixo',
    sets: [
      {
        strings: 4,
        tunings: [
          { key: 'padrao', label: 'Padrão', notes: BASS4 },
          halfDown('meio', BASS4),
          wholeDown('tom', BASS4),
          { key: 'dropd', label: 'Drop D', notes: ['D1', 'A1', 'D2', 'G2'] },
        ],
      },
      { strings: 5, tunings: [{ key: 'padrao', label: 'Padrão (Si grave)', notes: BASS5 }, { key: 'agudo', label: 'Dó agudo', notes: ['E1', 'A1', 'D2', 'G2', 'C3'] }, halfDown('meio', BASS5)] },
      { strings: 6, tunings: [{ key: 'padrao', label: 'Padrão', notes: BASS6 }, halfDown('meio', BASS6)] },
    ],
  },
  {
    key: 'ukulele',
    label: 'Ukulele',
    sets: [
      {
        strings: 4,
        tunings: [
          { key: 'padrao', label: 'Padrão (Sol agudo)', notes: ['G4', 'C4', 'E4', 'A4'] },
          { key: 'grave', label: 'Sol grave', notes: ['G3', 'C4', 'E4', 'A4'] },
          { key: 'baritono', label: 'Barítono', notes: ['D3', 'G3', 'B3', 'E4'] },
        ],
      },
    ],
  },
  {
    key: 'cavaquinho',
    label: 'Cavaquinho',
    sets: [
      {
        strings: 4,
        tunings: [
          { key: 'padrao', label: 'Natural (Ré Sol Si Ré)', notes: ['D4', 'G4', 'B4', 'D5'] },
          { key: 'bandolim', label: 'Bandolim (Sol Ré Lá Mi)', notes: ['G3', 'D4', 'A4', 'E5'] },
        ],
      },
    ],
  },
  {
    key: 'bandolim',
    label: 'Bandolim',
    sets: [{ strings: 8, tunings: [{ key: 'padrao', label: 'Padrão (pares)', notes: ['G3', 'D4', 'A4', 'E5'] }] }],
  },
  {
    key: 'violino',
    label: 'Violino',
    sets: [{ strings: 4, tunings: [{ key: 'padrao', label: 'Padrão', notes: ['G3', 'D4', 'A4', 'E5'] }] }],
  },
  {
    key: 'violoncelo',
    label: 'Violoncelo',
    sets: [{ strings: 4, tunings: [{ key: 'padrao', label: 'Padrão', notes: ['C2', 'G2', 'D3', 'A3'] }] }],
  },
  {
    key: 'cromatico',
    label: 'Cromático (qualquer nota)',
    sets: [{ strings: 0, tunings: [{ key: 'livre', label: 'Livre', notes: [] }] }],
  },
];

export type TunerSelection = { instrument: string; strings: number; tuning: string };
export const DEFAULT_TUNER: TunerSelection = { instrument: 'violao', strings: 6, tuning: 'padrao' };

/** Resolve a escolha salva (com fallback se algo não existir mais). */
export function resolveTuner(sel: Partial<TunerSelection> | null | undefined) {
  const inst = TUNER_INSTRUMENTS.find((i) => i.key === sel?.instrument) ?? TUNER_INSTRUMENTS[0];
  const set = inst.sets.find((s) => s.strings === sel?.strings) ?? inst.sets[0];
  const tuning = set.tunings.find((t) => t.key === sel?.tuning) ?? set.tunings[0];
  return { inst, set, tuning };
}

/** Faixa de busca do detector para a afinação (com folga para cordas bem desafinadas). */
export function searchRange(notes: string[], a4 = 440) {
  if (!notes.length) return { minFreq: 27, maxFreq: 1400 };
  const midis = notes.map(noteToMidi);
  return {
    minFreq: Math.max(25, midiToFreq(Math.min(...midis), a4) * 0.75),
    maxFreq: Math.min(1400, midiToFreq(Math.max(...midis), a4) * 1.4),
  };
}

/** Corda (índice em `notes`) mais perto da frequência ouvida, em cents. */
export function closestString(notes: string[], freq: number, a4 = 440) {
  let best = -1;
  let bestCents = Infinity;
  notes.forEach((n, i) => {
    const c = 1200 * Math.log2(freq / midiToFreq(noteToMidi(n), a4));
    if (Math.abs(c) < Math.abs(bestCents)) {
      bestCents = c;
      best = i;
    }
  });
  return { index: best, cents: bestCents };
}
