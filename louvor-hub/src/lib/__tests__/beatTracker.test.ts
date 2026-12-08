import { analyzeBeats, firstBeatAtOrAfter, localBpm, nearestBeat } from '../beatTracker';

/** Gravação sintética: bumbo no 1º tempo, chimbal nos outros, com o andamento acelerando. */
function synth(sr: number, dur: number, bpmAt: (t: number) => number) {
  const s = new Float32Array(sr * dur);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  for (let i = 0; i < s.length; i++) s[i] = rnd() * 0.02 + 0.08 * Math.sin((2 * Math.PI * 220 * i) / sr);
  const truth: number[] = [];
  for (let t = 1, k = 0; t < dur - 0.5; t += 60 / bpmAt(t), k++) {
    truth.push(t);
    const st = Math.round(t * sr);
    const kick = k % 4 === 0;
    for (let i = 0; i < 2000 && st + i < s.length; i++) s[st + i] += (kick ? 1 : 0.5) * Math.exp(-i / 300) * Math.sin((2 * Math.PI * (kick ? 60 : 1200) * i) / sr);
  }
  return { s, truth };
}

describe('detecção de batidas', () => {
  it('acompanha uma música que acelera e acha o 1º tempo', () => {
    const sr = 22050;
    const { s, truth } = synth(sr, 40, (t) => 90 + t * 0.5); // 90 → 110 BPM
    const map = analyzeBeats(s, sr, 90)!;
    expect(map).not.toBeNull();
    const errs = map.beats.slice(1, -1).map((b) => Math.min(...truth.map((x) => Math.abs(x - b))));
    expect(errs.filter((e) => e > 0.03).length / errs.length).toBeLessThan(0.05);
    // o 1º tempo detectado cai num bumbo (índice múltiplo de 4 na gravação)
    const down = map.beats[map.downbeat];
    const k = truth.findIndex((x) => Math.abs(x - down) < 0.03);
    expect(k % 4).toBe(0);
  });

  it('busca de batidas', () => {
    const beats = [0.5, 1, 1.5, 2, 2.5];
    expect(nearestBeat(beats, 1.2)).toBe(1);
    expect(nearestBeat(beats, 1.3)).toBe(2);
    expect(firstBeatAtOrAfter(beats, 1.01)).toBe(2);
    expect(firstBeatAtOrAfter(beats, 9)).toBe(5);
    expect(localBpm(beats, 1.5)).toBe(120);
  });
});
