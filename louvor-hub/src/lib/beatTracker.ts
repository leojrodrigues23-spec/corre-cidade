/**
 * Detecção de batidas ("beat tracking") de uma gravação — funções puras.
 *
 * 1. Força de ataque (spectral flux em escala log) a cada ~11,6 ms
 * 2. Andamento por autocorrelação, puxado para perto do BPM cadastrado
 * 3. Programação dinâmica (Ellis, 2007): escolhe a sequência de batidas que mais cai em
 *    ataques fortes sem fugir muito do andamento — acompanha músicas que aceleram/desaceleram
 * 4. 1º tempo do compasso: a fase em que os graves (bumbo/baixo) batem mais forte
 */

export type BeatMap = {
  /** Instantes de cada batida, em segundos. */
  beats: number[];
  /** Índice (em `beats`) de uma batida que é 1º tempo do compasso. */
  downbeat: number;
  /** Andamento médio detectado. */
  bpm: number;
  /**
   * Índices das batidas que começam cada compasso. Acompanha compassos "quebrados"
   * (um 2/4 no meio, uma virada) — sem isto, conta-se de `downbeat` em diante.
   */
  bars?: number[];
  /** Tempos por compasso usados para achar `bars`. */
  barBeats?: number;
};

const TARGET_SR = 22050;
const FFT = 1024;
const HOP = 256;

// ------------------------------------------------------------------ FFT (radix-2, in-place)
function fftMag(re: Float64Array, im: Float64Array, out: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k;
        const b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci;
        const ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
  for (let k = 0; k < out.length; k++) out[k] = Math.hypot(re[k], im[k]);
}

/** Reamostra (linear) para 22 050 Hz. */
export function resample(samples: Float32Array, sampleRate: number): Float32Array {
  if (sampleRate === TARGET_SR) return samples;
  const ratio = sampleRate / TARGET_SR;
  const out = new Float32Array(Math.floor(samples.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const x = i * ratio;
    const i0 = Math.floor(x);
    const f = x - i0;
    out[i] = samples[i0] * (1 - f) + (samples[i0 + 1] ?? samples[i0]) * f;
  }
  return out;
}

/**
 * Envelopes de ataque (geral e só dos graves, < ~170 Hz) e o "croma" (energia por nota, 12 valores)
 * de cada quadro de HOP amostras — o croma mostra onde o acorde muda.
 */
export function onsetEnvelopes(samples: Float32Array) {
  const frames = Math.max(0, Math.floor((samples.length - FFT) / HOP) + 1);
  const bins = FFT / 2 + 1;
  const bassBins = Math.ceil((170 * FFT) / TARGET_SR);
  const win = new Float64Array(FFT).map((_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / FFT));
  const re = new Float64Array(FFT);
  const im = new Float64Array(FFT);
  const mag = new Float64Array(bins);
  let prev = new Float64Array(bins);
  let cur = new Float64Array(bins);
  const all = new Float64Array(frames);
  const bass = new Float64Array(frames);
  const chroma = new Float32Array(frames * 12);
  const pitchClass = new Int8Array(bins).fill(-1);
  for (let k = 1; k < bins; k++) {
    const f = (k * TARGET_SR) / FFT;
    if (f >= 65 && f <= 2100) pitchClass[k] = (((Math.round(12 * Math.log2(f / 440)) + 69) % 12) + 12) % 12;
  }
  for (let f = 0; f < frames; f++) {
    const off = f * HOP;
    for (let i = 0; i < FFT; i++) {
      re[i] = samples[off + i] * win[i];
      im[i] = 0;
    }
    fftMag(re, im, mag);
    let s = 0;
    let sb = 0;
    for (let k = 1; k < bins; k++) {
      cur[k] = Math.log1p(100 * mag[k]);
      if (pitchClass[k] >= 0) chroma[f * 12 + pitchClass[k]] += mag[k];
      const d = cur[k] - prev[k];
      if (d > 0) {
        s += d;
        if (k <= bassBins) sb += d;
      }
    }
    all[f] = f === 0 ? 0 : s;
    bass[f] = f === 0 ? 0 : sb;
    [prev, cur] = [cur, prev];
  }
  return { all: normalize(detrend(all)), bass: normalize(detrend(bass)), chroma, fps: TARGET_SR / HOP };
}

/** Tira a média móvel (~1 s) e normaliza: destaca os ataques. */
function detrend(x: Float64Array) {
  const w = 43;
  const out = new Float64Array(x.length);
  let acc = 0;
  for (let i = 0; i < x.length; i++) {
    acc += x[i];
    if (i >= w) acc -= x[i - w];
    const mean = acc / Math.min(i + 1, w);
    out[i] = Math.max(0, x[i] - mean);
  }
  return out;
}

function normalize(x: Float64Array) {
  let sq = 0;
  for (const v of x) sq += v * v;
  const sd = Math.sqrt(sq / Math.max(1, x.length)) || 1;
  return x.map((v) => v / sd);
}

/** Andamento (BPM) por autocorrelação, com preferência perto de `hint`. */
export function estimateTempo(env: Float64Array, fps: number, hint: number | null) {
  const minLag = Math.floor((60 * fps) / 200);
  const maxLag = Math.ceil((60 * fps) / 50);
  const center = hint && hint > 0 ? hint : 110;
  let best = center;
  let bestScore = -Infinity;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let ac = 0;
    for (let i = lag; i < env.length; i++) ac += env[i] * env[i - lag];
    const bpm = (60 * fps) / lag;
    // log-gaussiana ao redor do BPM cadastrado (desvio de ~0,4 oitava; mais estreito se houver BPM)
    const sigma = hint ? 0.25 : 0.9;
    const prior = Math.exp(-0.5 * (Math.log2(bpm / center) / sigma) ** 2);
    const score = ac * prior;
    if (score > bestScore) {
      bestScore = score;
      best = bpm;
    }
  }
  return best;
}

/**
 * Andamento local ao longo da música: autocorrelação em janelas de ~6 s, a cada ~1 s,
 * procurando perto do andamento geral. Devolve o período (em quadros) para cada quadro.
 */
export function tempoCurve(env: Float64Array, fps: number, bpm: number) {
  const n = env.length;
  const P = (60 * fps) / bpm;
  const step = Math.round(fps);
  const half = Math.round(fps * 4);
  const minLag = Math.max(2, Math.floor(P * 0.78));
  const maxLag = Math.ceil(P * 1.28);
  const centers: number[] = [];
  const periods: number[] = [];
  for (let c = 0; c < n; c += step) {
    const a = Math.max(0, c - half);
    const b = Math.min(n, c + half);
    if (b - a < maxLag * 3) continue;
    const ac = new Float64Array(maxLag + 2);
    for (let lag = minLag - 1; lag <= maxLag + 1; lag++) {
      let s = 0;
      for (let i = a + lag; i < b; i++) s += env[i] * env[i - lag];
      ac[lag] = s / (b - a - lag);
    }
    let best = -1;
    let bestScore = -Infinity;
    for (let lag = minLag; lag <= maxLag; lag++) {
      const prior = Math.exp(-0.5 * (Math.log2(lag / P) / 0.1) ** 2);
      const sc = ac[lag] * prior;
      if (sc > bestScore) {
        bestScore = sc;
        best = lag;
      }
    }
    if (best < 0 || bestScore <= 0) continue;
    // interpolação parabólica para precisão abaixo de um quadro
    const y0 = ac[best - 1];
    const y1 = ac[best];
    const y2 = ac[best + 1];
    const den = y0 - 2 * y1 + y2;
    const frac = den < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (y0 - y2)) / den)) : 0;
    centers.push(c);
    periods.push(best + frac);
  }
  const out = new Float64Array(n).fill(P);
  if (!periods.length) return out;
  // mediana em 5 pontos: tira saltos isolados
  const med = periods.map((_, i) => {
    const w = periods.slice(Math.max(0, i - 4), i + 5).sort((x, y) => x - y);
    return w[w.length >> 1];
  });
  let k = 0;
  for (let t = 0; t < n; t++) {
    while (k < centers.length - 1 && centers[k + 1] <= t) k++;
    if (t <= centers[0]) out[t] = med[0];
    else if (k >= centers.length - 1) out[t] = med[med.length - 1];
    else {
      const f = (t - centers[k]) / (centers[k + 1] - centers[k]);
      out[t] = med[k] * (1 - f) + med[k + 1] * f;
    }
  }
  return out;
}

/** Programação dinâmica de batidas. `period` pode variar ao longo da música. Devolve os índices de quadro das batidas. */
export function trackBeats(env: Float64Array, fps: number, bpm: number, tightness = 100, period?: Float64Array) {
  const P = (60 * fps) / bpm;
  const per = period ?? new Float64Array(env.length).fill(P);
  const n = env.length;
  const score = new Float64Array(n);
  const back = new Int32Array(n).fill(-1);
  // suaviza o envelope com uma gaussiana do tamanho de ~1/32 de batida
  const local = smooth(env, Math.max(1, Math.round(P / 32)));
  for (let t = 0; t < n; t++) {
    const p = per[t];
    const lo = Math.round(p / 2);
    const hi = Math.round(p * 2);
    let best = 0;
    let arg = -1;
    for (let prev = Math.max(0, t - hi); prev <= t - lo; prev++) {
      const pen = Math.log((t - prev) / p);
      const v = score[prev] - tightness * pen * pen;
      if (arg === -1 || v > best) {
        best = v;
        arg = prev;
      }
    }
    score[t] = local[t] + (arg === -1 ? 0 : Math.max(0, best));
    back[t] = arg !== -1 && best > 0 ? arg : -1;
  }
  // termina no melhor ponto da última batida
  let end = n - 1;
  let endScore = -Infinity;
  for (let t = Math.max(0, n - Math.round(per[n - 1] ?? P)); t < n; t++) {
    if (score[t] > endScore) {
      endScore = score[t];
      end = t;
    }
  }
  const beats: number[] = [];
  for (let t = end; t >= 0; t = back[t]) {
    beats.push(t);
    if (back[t] === -1) break;
  }
  beats.reverse();
  // descarta batidas em trechos sem ataque (intro só de pad, fade-out) no começo/fim
  const strengths = beats.map((f) => local[f]).sort((x, y) => x - y);
  const median = strengths[Math.floor(strengths.length / 2)] ?? 0;
  const strong = (i: number) => local[i] > Math.max(0.15, median * 0.35);
  let a = 0;
  while (a < beats.length && !strong(beats[a])) a++;
  let b = beats.length - 1;
  while (b > a && !strong(beats[b])) b--;
  return beats.slice(a, b + 1);
}

function smooth(x: Float64Array, sigma: number) {
  const r = sigma * 3;
  const k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-0.5 * ((i - r) / sigma) ** 2));
  const ks = k.reduce((a, b) => a + b, 0);
  const out = new Float64Array(x.length);
  for (let i = 0; i < x.length; i++) {
    let s = 0;
    for (let j = -r; j <= r; j++) s += (x[i + j] ?? 0) * k[j + r];
    out[i] = s / ks;
  }
  return out;
}

function zscore(x: number[]) {
  const m = x.reduce((a, b) => a + b, 0) / Math.max(1, x.length);
  const sd = Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, x.length)) || 1;
  return x.map((v) => (v - m) / sd);
}

/**
 * Escolhe qual batida é o 1º tempo do compasso, somando duas pistas:
 * - os graves (bumbo/baixo) costumam bater mais forte no 1º tempo;
 * - o acorde costuma mudar no 1º tempo (mudança do croma entre uma batida e a anterior).
 */
export function findDownbeat(beatFrames: number[], bass: Float64Array, beatsPerBar: number, chroma?: Float32Array) {
  const n = beatFrames.length;
  const bassPeak = beatFrames.map((f) => {
    let peak = 0;
    for (let j = f - 2; j <= f + 2; j++) peak = Math.max(peak, bass[j] ?? 0);
    return peak;
  });
  let cue = zscore(bassPeak);
  if (chroma && n > 2) {
    const frames = chroma.length / 12;
    const seg = beatFrames.map((f, i) => {
      const end = Math.min(frames, beatFrames[i + 1] ?? f + 1);
      const v = new Float64Array(12);
      for (let t = f; t < end; t++) for (let c = 0; c < 12; c++) v[c] += chroma[t * 12 + c];
      const norm = Math.hypot(...v) || 1;
      return v.map((x) => x / norm);
    });
    const change = seg.map((v, i) => {
      if (i === 0) return 0;
      let dot = 0;
      for (let c = 0; c < 12; c++) dot += v[c] * seg[i - 1][c];
      return 1 - dot;
    });
    const zc = zscore(change);
    cue = cue.map((v, i) => v + zc[i]);
  }
  return trackBars(cue, beatsPerBar);
}

/**
 * Viterbi sobre a posição no compasso: normalmente anda 1 tempo por batida, mas pode
 * "pular" (compasso irregular) quando a evidência de vários compassos pede. Devolve os
 * índices das batidas que são 1º tempo.
 */
export function trackBars(cue: number[], beatsPerBar: number, switchPenalty = 6) {
  const n = cue.length;
  const B = beatsPerBar;
  if (!n) return [];
  let score = new Float64Array(B);
  for (let p = 0; p < B; p++) score[p] = p === 0 ? cue[0] : 0;
  const back: Int8Array[] = [new Int8Array(B).fill(-1)];
  for (let i = 1; i < n; i++) {
    const next = new Float64Array(B);
    const from = new Int8Array(B);
    let bestAny = 0;
    for (let p = 1; p < B; p++) if (score[p] > score[bestAny]) bestAny = p;
    for (let q = 0; q < B; q++) {
      const prev = (q - 1 + B) % B;
      let v = score[prev];
      let arg = prev;
      if (score[bestAny] - switchPenalty > v) {
        v = score[bestAny] - switchPenalty;
        arg = bestAny;
      }
      next[q] = v + (q === 0 ? cue[i] : 0);
      from[q] = arg;
    }
    score = next;
    back.push(from);
  }
  let p = 0;
  for (let q = 1; q < B; q++) if (score[q] > score[p]) p = q;
  const phase = new Int8Array(n);
  for (let i = n - 1; i >= 0; i--) {
    phase[i] = p;
    p = back[i][p];
  }
  const bars: number[] = [];
  for (let i = 0; i < n; i++) if (phase[i] === 0) bars.push(i);
  return bars;
}

/** Posição da batida `i` no compasso (0 = 1º tempo). */
export function barPosition(map: Pick<BeatMap, 'downbeat' | 'bars' | 'barBeats'>, i: number, beatsPerBar: number) {
  const mod = (x: number) => ((x % beatsPerBar) + beatsPerBar) % beatsPerBar;
  const bars = map.bars?.length && map.barBeats === beatsPerBar ? map.bars : null;
  if (!bars) return mod(i - map.downbeat);
  // último início de compasso <= i
  let lo = 0;
  let hi = bars.length - 1;
  if (i < bars[0]) return mod(i - bars[0]);
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (bars[mid] <= i) lo = mid;
    else hi = mid - 1;
  }
  return mod(i - bars[lo]);
}

/** A pessoa disse que a batida `i` é 1º tempo: desloca a contagem a partir daí (e mantém os compassos irregulares). */
export function markDownbeat(map: BeatMap, i: number, beatsPerBar: number): BeatMap {
  if (!map.bars?.length || map.barBeats !== beatsPerBar) return { ...map, downbeat: i };
  const shift = barPosition(map, i, beatsPerBar);
  if (!shift) return map;
  const bars = map.bars.map((b) => b + shift).filter((b) => b < map.beats.length);
  return { ...map, downbeat: bars[0] ?? i, bars };
}

/** Analisa a gravação inteira. `samples` é mono; `bpmHint` é o BPM cadastrado (se houver). */
export function analyzeBeats(samples: Float32Array, sampleRate: number, bpmHint: number | null, beatsPerBar = 4): BeatMap | null {
  const mono = resample(samples, sampleRate);
  const { all, bass, chroma, fps } = onsetEnvelopes(mono);
  if (all.length < fps * 5) return null;
  const tempo = estimateTempo(all, fps, bpmHint);
  const frames = trackBeats(all, fps, tempo, 100, tempoCurve(all, fps, tempo));
  if (frames.length < 8) return null;
  // +10 ms: o ataque aparece no envelope um pouco antes do pico do som (medido com cliques sintéticos)
  const beats = frames.map((f) => Math.round(((f * HOP + FFT / 2) / TARGET_SR + 0.01) * 1000) / 1000);
  const span = beats[beats.length - 1] - beats[0];
  const bars = findDownbeat(frames, bass, beatsPerBar, chroma);
  return {
    beats,
    downbeat: bars[0] ?? 0,
    bars,
    barBeats: beatsPerBar,
    bpm: Math.round(((beats.length - 1) * 60 * 10) / span) / 10,
  };
}

/** Batida mais próxima de `t` segundos (busca binária). */
export function nearestBeat(beats: readonly number[], t: number) {
  let lo = 0;
  let hi = beats.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (beats[mid] < t) lo = mid + 1;
    else hi = mid;
  }
  if (lo > 0 && Math.abs(beats[lo - 1] - t) < Math.abs(beats[lo] - t)) return lo - 1;
  return lo;
}

/** Primeira batida com instante >= t. */
export function firstBeatAtOrAfter(beats: readonly number[], t: number) {
  let lo = 0;
  let hi = beats.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (beats[mid] < t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Andamento local (BPM) em torno do instante t, pela média de ~8 batidas. */
export function localBpm(beats: readonly number[], t: number) {
  if (beats.length < 2) return null;
  const i = nearestBeat(beats, t);
  const a = Math.max(0, i - 4);
  const b = Math.min(beats.length - 1, i + 4);
  if (b <= a) return null;
  return Math.round(((b - a) * 60) / (beats[b] - beats[a]));
}
