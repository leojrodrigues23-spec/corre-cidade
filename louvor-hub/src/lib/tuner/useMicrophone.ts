/**
 * Microfone em tempo real (celular): guarda os últimos segundos de áudio num buffer
 * circular; a tela lê o trecho mais recente quando quiser (`read`).
 */
import { requestRecordingPermissionsAsync, setAudioModeAsync, useAudioStream } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

export type MicState = 'off' | 'starting' | 'on' | 'denied' | 'error';
const RING = 1 << 15;

export function useMicrophone(active: boolean) {
  const [state, setState] = useState<MicState>('off');
  const ring = useRef(new Float32Array(RING));
  const written = useRef(0);
  const rate = useRef(48000);

  const { stream } = useAudioStream({
    sampleRate: 48000,
    channels: 1,
    encoding: 'float32',
    onBuffer: (b) => {
      const data = new Float32Array(b.data);
      const ch = Math.max(1, b.channels);
      rate.current = b.sampleRate;
      const buf = ring.current;
      let w = written.current;
      for (let i = 0; i < data.length; i += ch) buf[w++ % RING] = data[i];
      written.current = w;
    },
  });

  useEffect(() => {
    if (!active) return;
    let stopped = false;
    void (async () => {
      setState('starting');
      const perm = await requestRecordingPermissionsAsync();
      if (stopped) return;
      if (!perm.granted) return setState('denied');
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      if (stopped) return;
      written.current = 0;
      await stream.start();
      if (!stopped) setState('on');
    })().catch(() => !stopped && setState('error'));
    return () => {
      stopped = true;
      try {
        stream.stop();
      } catch {
        // já parado
      }
      setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
    };
  }, [active, stream]);

  /** Últimas `n` amostras (ou null se ainda não chegou áudio suficiente). */
  const read = useCallback((n: number) => {
    const w = written.current;
    if (w < n) return null;
    const out = new Float32Array(n);
    const buf = ring.current;
    for (let i = 0; i < n; i++) out[i] = buf[(w - n + i) % RING];
    return { samples: out, sampleRate: rate.current };
  }, []);

  return { state: active ? state : 'off', read };
}
