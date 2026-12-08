import type { BeatMap } from './beatTracker';

/** No celular não há como decodificar o áudio inteiro: a análise é feita pelo site (computador ou navegador). */
export const canAnalyzeAudio = false;

export async function analyzeAudioUrl(_url: string, _bpmHint: number | null, _beatsPerBar = 4): Promise<BeatMap | null> {
  return null;
}
