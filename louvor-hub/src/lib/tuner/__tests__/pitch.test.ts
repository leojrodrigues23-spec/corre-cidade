import { closestString, resolveTuner, searchRange, TUNER_INSTRUMENTS } from '../instruments';
import { detectPitch, midiToFreq, nearestNote, noteToMidi } from '../pitch';

/** Nota de corda sintética: fundamental + harmônicos, com decaimento e um pouco de ruído. */
function pluck(freq: number, sr: number, n: number, opts: { weakFundamental?: boolean } = {}) {
  const x = new Float32Array(n);
  let seed = 3;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  const amps = opts.weakFundamental ? [0.15, 1, 0.7, 0.5, 0.3] : [1, 0.6, 0.4, 0.25, 0.15];
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    let v = 0;
    amps.forEach((a, h) => (v += a * Math.sin(2 * Math.PI * freq * (h + 1) * t + h)));
    x[i] = 0.2 * v * Math.exp(-t * 1.5) + rnd() * 0.01;
  }
  return x;
}

const cents = (a: number, b: number) => 1200 * Math.log2(a / b);

describe('afinador — detecção de altura', () => {
  it.each([
    ['B0 (baixo 5 cordas)', 30.87, 48000, 8192],
    ['E1 (baixo)', 41.2, 48000, 8192],
    ['E2 (violão)', 82.41, 48000, 4096],
    ['A2 + 7 cents', 110 * 2 ** (7 / 1200), 44100, 4096],
    ['G3 − 12 cents', 196 * 2 ** (-12 / 1200), 48000, 4096],
    ['E4', 329.63, 44100, 4096],
    ['A4', 440, 48000, 4096],
    ['E5 (violino)', 659.26, 48000, 4096],
  ])('%s com precisão de 1 cent', (_, f, sr, n) => {
    const r = detectPitch(pluck(f, sr, n), sr, 25, 1400);
    expect(r).not.toBeNull();
    expect(Math.abs(cents(r!.freq, f))).toBeLessThan(1);
  });

  it('não cai uma oitava acima quando a fundamental é fraca (graves)', () => {
    const f = 41.2;
    const r = detectPitch(pluck(f, 48000, 8192, { weakFundamental: true }), 48000, 25, 450);
    expect(Math.abs(cents(r!.freq, f))).toBeLessThan(2);
  });

  it('silêncio e ruído não viram nota', () => {
    expect(detectPitch(new Float32Array(4096), 48000)).toBeNull();
    let seed = 9;
    const noise = new Float32Array(4096).map(() => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.5);
    const r = detectPitch(noise, 48000);
    expect(r === null || r.clarity < 0.85).toBe(true);
  });
});

describe('afinador — notas e instrumentos', () => {
  it('converte notas', () => {
    expect(noteToMidi('A4')).toBe(69);
    expect(noteToMidi('E2')).toBe(40);
    expect(noteToMidi('Bb1')).toBe(34);
    expect(midiToFreq(69, 442)).toBe(442);
    const n = nearestNote(445);
    expect(n.name).toBe('A');
    expect(n.octave).toBe(4);
    expect(n.cents).toBeCloseTo(19.56, 1);
  });

  it('acha a corda certa', () => {
    const { tuning } = resolveTuner({ instrument: 'violao', strings: 6, tuning: 'padrao' });
    expect(closestString(tuning.notes, 110.5).index).toBe(1); // Lá
    expect(closestString(tuning.notes, 80).index).toBe(0); // Mi grave baixo
  });

  it('cada instrumento tem afinações coerentes com o número de cordas', () => {
    for (const inst of TUNER_INSTRUMENTS)
      for (const set of inst.sets)
        for (const t of set.tunings) {
          t.notes.forEach((n) => expect(() => noteToMidi(n)).not.toThrow());
          if (inst.key === 'violao' || inst.key === 'guitarra' || inst.key === 'baixo') {
            if (set.strings !== 12) expect(t.notes).toHaveLength(set.strings);
          }
        }
    expect(resolveTuner({ instrument: 'baixo', strings: 5 }).tuning.notes[0]).toBe('B0');
    expect(resolveTuner({ instrument: 'nao-existe' }).inst.key).toBe('violao');
    expect(resolveTuner({ instrument: 'guitarra', strings: 6, tuning: 'meio' }).tuning.notes[0]).toBe('D#2');
    const r = searchRange(['B0', 'G2']);
    expect(r.minFreq).toBeLessThan(30.87);
  });
});
