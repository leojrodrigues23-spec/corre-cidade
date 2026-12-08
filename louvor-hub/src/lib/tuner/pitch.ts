/**
 * Detecção de altura (frequência fundamental) para o afinador — algoritmo YIN
 * (de Cheveigné & Kawahara, 2002) com interpolação parabólica: precisão bem abaixo de 1 cent
 * em notas sustentadas.
 */

export type PitchReading = {
  /** Frequência fundamental em Hz. */
  freq: number;
  /** 0…1 — quão "limpa" (periódica) está a nota. Abaixo de ~0,85 costuma ser ruído. */
  clarity: number;
  /** Volume (RMS) do trecho. */
  rms: number;
};

/** Reduz a taxa pela metade (média de pares: já serve de filtro passa-baixa simples). */
function decimate(x: Float32Array) {
  const out = new Float32Array(x.length >> 1);
  for (let i = 0; i < out.length; i++) out[i] = 0.5 * (x[2 * i] + x[2 * i + 1]);
  return out;
}

/**
 * Frequência fundamental do trecho `input` (mono, -1…1). `minFreq`/`maxFreq` limitam a busca
 * (ex.: 25–420 Hz para baixo). Devolve null se estiver em silêncio ou sem nota definida.
 */
export function detectPitch(input: Float32Array, sampleRate: number, minFreq = 30, maxFreq = 1400, minRms = 0.006): PitchReading | null {
  let x = input;
  let sr = sampleRate;
  // acima de ~30 kHz, metade da taxa basta e corta o custo pela metade (ou mais)
  while (sr > 30000 && maxFreq * 4 < sr / 2) {
    x = decimate(x);
    sr /= 2;
  }
  let sq = 0;
  let mean = 0;
  for (let i = 0; i < x.length; i++) mean += x[i];
  mean /= x.length || 1;
  for (let i = 0; i < x.length; i++) sq += (x[i] - mean) ** 2;
  const rms = Math.sqrt(sq / (x.length || 1));
  if (rms < minRms) return null;

  const tauMin = Math.max(2, Math.floor(sr / maxFreq));
  const tauMax = Math.min(Math.ceil(sr / minFreq), Math.floor(x.length / 2));
  if (tauMax <= tauMin + 2) return null;
  const W = x.length - tauMax;
  // diferença quadrática + média cumulativa normalizada
  const d = new Float64Array(tauMax + 2);
  for (let tau = 1; tau <= tauMax + 1; tau++) {
    let s = 0;
    for (let j = 0; j < W; j++) {
      const v = x[j] - x[j + tau];
      s += v * v;
    }
    d[tau] = s;
  }
  const cmnd = new Float64Array(tauMax + 2);
  cmnd[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= tauMax + 1; tau++) {
    running += d[tau];
    cmnd[tau] = running ? (d[tau] * tau) / running : 1;
  }
  // primeiro vale abaixo do limiar (evita pular uma oitava abaixo); senão, o menor valor
  let tau = -1;
  for (let t = tauMin; t <= tauMax; t++) {
    if (cmnd[t] < 0.12) {
      while (t + 1 <= tauMax && cmnd[t + 1] < cmnd[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau === -1) {
    let best = tauMin;
    for (let t = tauMin + 1; t <= tauMax; t++) if (cmnd[t] < cmnd[best]) best = t;
    if (cmnd[best] > 0.35) return null;
    tau = best;
  }
  // interpolação parabólica no vale
  const y0 = cmnd[tau - 1];
  const y1 = cmnd[tau];
  const y2 = cmnd[tau + 1];
  const den = y0 - 2 * y1 + y2;
  const shift = den > 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (y0 - y2)) / den)) : 0;
  const freq = sr / (tau + shift);
  if (freq < minFreq * 0.97 || freq > maxFreq * 1.03) return null;
  return { freq, clarity: Math.max(0, Math.min(1, 1 - y1)), rms };
}

// ------------------------------------------------------------------ notas
export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
export const NOTE_SOLFEGE = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si'] as const;

/** "E2" → número MIDI (40). Aceita sustenido (#) e bemol (b). */
export function noteToMidi(note: string) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(note.trim());
  if (!m) throw new Error(`Nota inválida: ${note}`);
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1] as 'C'];
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return (Number(m[3]) + 1) * 12 + base + acc;
}

export const midiToFreq = (midi: number, a4 = 440) => a4 * 2 ** ((midi - 69) / 12);
export const centsBetween = (freq: number, ref: number) => 1200 * Math.log2(freq / ref);

export function midiName(midi: number) {
  const pc = ((midi % 12) + 12) % 12;
  return { name: NOTE_NAMES[pc], solfege: NOTE_SOLFEGE[pc], octave: Math.floor(midi / 12) - 1 };
}

/** Nota cromática mais próxima e o desvio em cents (−50…+50). */
export function nearestNote(freq: number, a4 = 440) {
  const exact = 69 + 12 * Math.log2(freq / a4);
  const midi = Math.round(exact);
  return { midi, cents: (exact - midi) * 100, ...midiName(midi) };
}
