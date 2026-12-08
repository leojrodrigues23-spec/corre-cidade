/** Microfone em tempo real (navegador): getUserMedia + AnalyserNode, sem filtros de voz. */
import { useCallback, useEffect, useRef, useState } from 'react';

export type MicState = 'off' | 'starting' | 'on' | 'denied' | 'error';

export function useMicrophone(active: boolean) {
  const [state, setState] = useState<MicState>('off');
  const analyser = useRef<AnalyserNode | null>(null);
  const rate = useRef(48000);

  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let ctx: AudioContext | null = null;
    let media: MediaStream | null = null;
    void (async () => {
      setState('starting');
      if (!navigator.mediaDevices?.getUserMedia) return setState('error');
      try {
        // sem cancelamento de eco/ruído/ganho automático: eles distorcem a afinação
        media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      } catch (e) {
        if (!stopped) setState((e as Error)?.name === 'NotAllowedError' ? 'denied' : 'error');
        return;
      }
      if (stopped) {
        media.getTracks().forEach((tr) => tr.stop());
        return;
      }
      ctx = new AudioContext();
      await ctx.resume().catch(() => {});
      const node = ctx.createAnalyser();
      node.fftSize = 16384;
      ctx.createMediaStreamSource(media).connect(node);
      analyser.current = node;
      rate.current = ctx.sampleRate;
      setState('on');
    })();
    return () => {
      stopped = true;
      analyser.current = null;
      media?.getTracks().forEach((tr) => tr.stop());
      ctx?.close().catch(() => {});
    };
  }, [active]);

  const read = useCallback((n: number) => {
    const node = analyser.current;
    if (!node) return null;
    const buf = new Float32Array(node.fftSize);
    node.getFloatTimeDomainData(buf);
    return { samples: buf.subarray(Math.max(0, buf.length - n)), sampleRate: rate.current };
  }, []);

  return { state: active ? state : 'off', read };
}
