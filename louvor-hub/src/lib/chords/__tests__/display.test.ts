import { parseChordPro } from '../chordpro';
import { applyDisplayMode, resolveDisplayMode } from '../display';

const sheet = parseChordPro('{c: Refrão}\n[G]Santo, [D]santo\n[G] [C]\n\n{c: Intro}\n[A] [E]');

describe('modos de exibição', () => {
  it('vocal vê só a letra; quem toca vê a cifra', () => {
    expect(resolveDisplayMode(['Vocal'], {}, null)).toBe('lyrics');
    expect(resolveDisplayMode(['Vocal', 'Baixo'], {}, null)).toBe('full');
    expect(resolveDisplayMode([], {}, null)).toBe('full');
    expect(resolveDisplayMode(['Baixo'], { Baixo: 'chords' }, null)).toBe('chords');
    expect(resolveDisplayMode(['Baixo'], {}, 'Vocal')).toBe('lyrics');
  });

  it('só a letra tira acordes e partes sem letra', () => {
    const out = applyDisplayMode(sheet, 'lyrics');
    expect(out.sections).toHaveLength(1);
    expect(out.sections[0].lines).toEqual([{ kind: 'lyrics', segments: [{ chord: null, text: 'Santo, santo' }] }]);
  });

  it('só os acordes tira a letra', () => {
    const out = applyDisplayMode(sheet, 'chords');
    expect(out.sections[0].lines[0]).toEqual({ kind: 'chords', chords: ['G', 'D'] });
    expect(out.sections[1].lines[0]).toEqual({ kind: 'chords', chords: ['A', 'E'] });
  });
});
