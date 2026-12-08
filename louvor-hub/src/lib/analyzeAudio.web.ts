import { analyzeBeats, type BeatMap } from './beatTracker';

export const canAnalyzeAudio = typeof window !== 'undefined' && !!(window.AudioContext || (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext);

/** Baixa e decodifica o áudio no navegador e detecta as batidas (leva 1–3 s numa música de 5 min). */
export async function analyzeAudioUrl(url: string, bpmHint: number | null, beatsPerBar = 4): Promise<BeatMap | null> {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Não foi possível baixar o áudio.');
  const data = await res.arrayBuffer();
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  try {
    const audio = await ctx.decodeAudioData(data);
    const mono = new Float32Array(audio.length);
    for (let c = 0; c < audio.numberOfChannels; c++) {
      const ch = audio.getChannelData(c);
      for (let i = 0; i < ch.length; i++) mono[i] += ch[i] / audio.numberOfChannels;
    }
    // deixa a tela atualizar ("Analisando…") antes do cálculo pesado
    await new Promise((r) => setTimeout(r, 30));
    return analyzeBeats(mono, audio.sampleRate, bpmHint, beatsPerBar);
  } finally {
    ctx.close().catch(() => {});
  }
}
