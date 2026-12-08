/**
 * Metrônomo que bate sozinho ou junto com o áudio da música.
 *
 * O agendamento olha um "relógio" (a posição do áudio, ou o tempo desde o play) e marca
 * os cliques que caem nos próximos milissegundos. No navegador o clique é gerado pela
 * Web Audio API, com precisão de amostra; no celular toca um som curto.
 */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { barPosition, firstBeatAtOrAfter, type BeatMap } from './beatTracker';

export const BPM_MIN = 30;
export const BPM_MAX = 260;
export const clampBpm = (bpm: number) => Math.max(BPM_MIN, Math.min(BPM_MAX, Math.round(bpm)));

type Options = {
  bpm: number;
  beatsPerBar: number;
  accent: boolean;
  volume: number;
  running: boolean;
  /** Posição atual em segundos (ex.: do áudio). Sem relógio, conta desde o play. null = pausado. */
  clock?: (() => number | null) | null;
  /** Onde cai o 1º tempo no relógio, em segundos. */
  offsetSec?: number;
  /** Batidas detectadas na gravação: com o áudio, o clique segue a música de verdade. */
  beatMap?: BeatMap | null;
  /** Cliques por tempo: 1 = só o tempo, 2 = colcheias (ou compasso dobrado), 3 = tercinas, 4 = semicolcheias. */
  subdivision?: number;
  /** Volume das subdivisões em relação ao tempo (1 = igual, como no compasso dobrado). */
  subVolume?: number;
};

export type ClickKind = 'accent' | 'beat' | 'sub';

/** Índice da batida que cai em `pos` (pode ser negativo antes do 1º tempo). */
export function beatIndexAt(pos: number, bpm: number, offsetSec: number) {
  return Math.floor((pos - offsetSec) / (60 / bpm) + 1e-6);
}

/** Próximo ajuste do 1º tempo quando a pessoa toca "marcar o 1º tempo" em `pos` segundos. */
export function offsetFromTap(posSec: number, bpm: number, beatsPerBar: number) {
  const bar = (60 / bpm) * beatsPerBar;
  return ((posSec % bar) + bar) % bar;
}

// ---------------------------------------------------------------- som
type Clicker = { now: () => number; click: (atDelaySec: number, kind: ClickKind, volume: number) => void; dispose: () => void };

function webClicker(): Clicker | null {
  const Ctx = (globalThis as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
    ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  ctx.resume().catch(() => {});
  return {
    now: () => ctx.currentTime,
    click: (delay, kind, volume) => {
      const at = ctx.currentTime + Math.max(0, delay);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = kind === 'accent' ? 1760 : kind === 'beat' ? 1100 : 800;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), at + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.06);
    },
    dispose: () => {
      ctx.close().catch(() => {});
    },
  };
}

function nativeClicker(): Clicker {
  // o clique toca mesmo com o celular no modo silencioso
  setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  const hi: AudioPlayer = createAudioPlayer(require('../../assets/sounds/click-hi.wav'));
  const lo: AudioPlayer = createAudioPlayer(require('../../assets/sounds/click-lo.wav'));
  const timers = new Set<ReturnType<typeof setTimeout>>();
  return {
    now: () => Date.now() / 1000,
    click: (delay, kind, volume) => {
      const id = setTimeout(() => {
        timers.delete(id);
        const p = kind === 'accent' ? hi : lo;
        p.volume = volume;
        p.seekTo(0).catch(() => {});
        p.play();
      }, Math.max(0, delay * 1000));
      timers.add(id);
    },
    dispose: () => {
      timers.forEach(clearTimeout);
      hi.remove();
      lo.remove();
    },
  };
}

// ---------------------------------------------------------------- hook
/**
 * Liga o metrônomo enquanto `running`. Devolve a batida atual do compasso (0…beats-1) para piscar na tela.
 * Internamente conta "tiques": cada tempo tem `subdivision` tiques.
 */
export function useMetronome({ bpm, beatsPerBar, accent, volume, running, clock, offsetSec = 0, beatMap, subdivision = 1, subVolume = 0.55 }: Options) {
  const [beat, setBeat] = useState(-1);
  const opts = useRef({ bpm, beatsPerBar, accent, volume, clock, offsetSec, beatMap, subdivision, subVolume });
  opts.current = { bpm, beatsPerBar, accent, volume, clock, offsetSec, beatMap, subdivision, subVolume };

  useEffect(() => {
    if (!running) return;
    const clicker = Platform.OS === 'web' ? webClicker() : nativeClicker();
    if (!clicker) return;
    const web = Platform.OS === 'web';
    const lookahead = web ? 0.12 : 0.04;
    const started = Date.now() / 1000;
    let lastScheduled = -Infinity; // último tique agendado
    let lastSub = 0;
    let lastPos = -1;
    let drift: number | null = null; // relógio do som − posição do áudio (suavizado)
    const visualTimers = new Set<ReturnType<typeof setTimeout>>();

    const tick = () => {
      const o = opts.current;
      const pos = o.clock ? o.clock() : Date.now() / 1000 - started;
      if (pos === null) {
        drift = null;
        return; // áudio pausado
      }
      const sub = Math.max(1, Math.round(o.subdivision));
      const map = o.clock && o.beatMap?.beats.length ? o.beatMap : null;
      const beats = map?.beats ?? null;
      const spb = 60 / o.bpm;
      const timeOf = (j: number) => {
        const b = Math.floor(j / sub);
        const frac = (j - b * sub) / sub;
        if (!beats) return o.offsetSec + (b + frac) * spb;
        const next = beats[b + 1] ?? beats[b] + (beats[b] - (beats[b - 1] ?? beats[b] - spb));
        return beats[b] + frac * (next - beats[b]);
      };
      const tickFrom = (t: number) => {
        if (!beats) return Math.ceil(((t - o.offsetSec) / spb) * sub - 1e-6);
        const b = firstBeatAtOrAfter(beats, t);
        // pode haver subdivisões da batida anterior ainda por vir
        let j = Math.max(0, (b - 1) * sub);
        while (j < b * sub && timeOf(j) < t) j++;
        return j;
      };
      const posInBar = (b: number) =>
        map ? barPosition(map, b, o.beatsPerBar) : (((b % o.beatsPerBar) + o.beatsPerBar) % o.beatsPerBar);

      // a posição do áudio anda "aos pulinhos"; compara com o relógio do som e suaviza
      const now = clicker.now();
      const measured = now - pos;
      if (drift === null || Math.abs(measured - drift) > 0.08) drift = measured;
      else drift = drift * 0.9 + measured * 0.1;
      const smoothPos = now - drift;

      // pulou (arrastou o áudio) ou mudou a subdivisão: recomeça a contagem
      if (pos < lastPos - 0.05 || pos > lastPos + 1 || sub !== lastSub) lastScheduled = tickFrom(smoothPos) - 1;
      lastPos = pos;
      lastSub = sub;
      let next = Math.max(lastScheduled + 1, tickFrom(smoothPos));
      for (;;) {
        if (beats && next >= beats.length * sub) break;
        const at = timeOf(next);
        if (at > smoothPos + lookahead) break;
        if (at >= 0) {
          const b = Math.floor(next / sub);
          const onBeat = next % sub === 0;
          const inBar = posInBar(b);
          const delay = Math.max(0, at - smoothPos);
          const kind: ClickKind = !onBeat ? 'sub' : o.accent && inBar === 0 ? 'accent' : 'beat';
          const vol = kind === 'accent' || (inBar === 0 && onBeat) ? o.volume : kind === 'beat' ? o.volume * 0.75 : o.volume * 0.75 * o.subVolume;
          clicker.click(delay, kind, vol);
          if (onBeat) {
            const id = setTimeout(() => {
              visualTimers.delete(id);
              setBeat(inBar);
            }, delay * 1000);
            visualTimers.add(id);
          }
        }
        lastScheduled = next;
        next += 1;
      }
    };
    tick();
    const interval = setInterval(tick, web ? 25 : 10);
    return () => {
      clearInterval(interval);
      visualTimers.forEach(clearTimeout);
      clicker.dispose();
    };
  }, [running]);

  return running ? beat : -1;
}

/** Tap tempo: média dos intervalos entre os últimos toques (ignora toques com pausa longa). */
export function tapTempo(taps: readonly number[], now: number): { taps: number[]; bpm: number | null } {
  const recent = [...taps, now].filter((t) => now - t < 4).slice(-8);
  // recomeça se o último toque foi há mais de 2 s
  const last = taps[taps.length - 1];
  const list = last !== undefined && now - last > 2 ? [now] : recent;
  if (list.length < 2) return { taps: list, bpm: null };
  const intervals = list.slice(1).map((t, i) => t - list[i]);
  const sorted = [...intervals].sort((a, b) => a - b);
  const med = sorted[sorted.length >> 1];
  // descarta toques fora (± 30 % da mediana)
  const good = intervals.filter((d) => Math.abs(d - med) < med * 0.3);
  const avg = good.reduce((a, b) => a + b, 0) / good.length;
  return { taps: list, bpm: Math.max(BPM_MIN, Math.min(BPM_MAX, Math.round(600 / avg) / 10)) };
}
