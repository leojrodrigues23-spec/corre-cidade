import { beatIndexAt, clampBpm, offsetFromTap } from '../metronome';

jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn() }));

describe('metrônomo', () => {
  it('conta as batidas a partir do 1º tempo', () => {
    expect(beatIndexAt(0, 120, 0)).toBe(0);
    expect(beatIndexAt(0.5, 120, 0)).toBe(1);
    expect(beatIndexAt(0.2, 120, 0.4)).toBe(-1);
  });
  it('ajusta o 1º tempo pelo toque', () => {
    // 60 BPM, 4/4: compasso de 4 s; toque aos 9,5 s => 1º tempo em 1,5 s
    expect(offsetFromTap(9.5, 60, 4)).toBeCloseTo(1.5);
  });
  it('limita o BPM', () => {
    expect(clampBpm(10)).toBe(30);
    expect(clampBpm(300)).toBe(260);
  });
});
