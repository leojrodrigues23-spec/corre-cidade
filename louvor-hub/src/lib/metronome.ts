/**
 * Metrônomo que bate sozinho ou junto com o áudio da música.
 *
 * O agendamento olha um "relógio" (a posição do áudio, ou o tempo desde o play) e marca
 * os cliques que caem nos próximos milissegundos. No navegador o clique é gerado pela
 * Web Audio API, com precisão de amostra; no celular toca um som curto.
 */
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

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
};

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
type Clicker = { now: () => number; click: (atDelaySec: number, accent: boolean, volume: number) => void; dispose: () => void };

function webClicker(): Clicker | null {
  const Ctx = (globalThis as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
    ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  ctx.resume().catch(() => {});
  return {
    now: () => ctx.currentTime,
    click: (delay, accent, volume) => {
      const at = ctx.currentTime + Math.max(0, delay);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = accent ? 1760 : 1100;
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
  const hi: AudioPlayer = createAudioPlayer(require('../../assets/sounds/click-hi.wav'));
  const lo: AudioPlayer = createAudioPlayer(require('../../assets/sounds/click-lo.wav'));
  const timers = new Set<ReturnType<typeof setTimeout>>();
  return {
    now: () => Date.now() / 1000,
    click: (delay, accent, volume) => {
      const id = setTimeout(() => {
        timers.delete(id);
        const p = accent ? hi : lo;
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
/** Liga o metrônomo enquanto `running`. Devolve a batida atual do compasso (0…beats-1) para piscar na tela. */
export function useMetronome({ bpm, beatsPerBar, accent, volume, running, clock, offsetSec = 0 }: Options) {
  const [beat, setBeat] = useState(-1);
  const opts = useRef({ bpm, beatsPerBar, accent, volume, clock, offsetSec });
  opts.current = { bpm, beatsPerBar, accent, volume, clock, offsetSec };

  useEffect(() => {
    if (!running) return;
    const clicker = Platform.OS === 'web' ? webClicker() : nativeClicker();
    if (!clicker) return;
    const web = Platform.OS === 'web';
    const lookahead = web ? 0.12 : 0.04;
    const started = Date.now() / 1000;
    let lastScheduled = -Infinity; // índice da última batida agendada
    let lastPos = -1;
    const visualTimers = new Set<ReturnType<typeof setTimeout>>();

    const tick = () => {
      const o = opts.current;
      const pos = o.clock ? o.clock() : Date.now() / 1000 - started;
      if (pos === null) return; // áudio pausado
      // pulou (arrastou o áudio para trás/frente): recomeça a contagem
      if (pos < lastPos - 0.05 || pos > lastPos + 1) lastScheduled = beatIndexAt(pos, o.bpm, o.offsetSec) - (pos === 0 ? 1 : 0);
      lastPos = pos;
      const spb = 60 / o.bpm;
      let next = Math.max(lastScheduled + 1, Math.ceil((pos - o.offsetSec) / spb - 1e-6));
      for (;;) {
        const at = o.offsetSec + next * spb;
        if (at > pos + lookahead) break;
        if (at >= 0) {
          const inBar = ((next % o.beatsPerBar) + o.beatsPerBar) % o.beatsPerBar;
          const delay = at - pos;
          clicker.click(delay, o.accent && inBar === 0, inBar === 0 ? o.volume : o.volume * 0.75);
          const id = setTimeout(() => {
            visualTimers.delete(id);
            setBeat(inBar);
          }, delay * 1000);
          visualTimers.add(id);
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
