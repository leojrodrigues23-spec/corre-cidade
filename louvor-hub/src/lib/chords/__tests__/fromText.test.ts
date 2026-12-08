import { parseChordPro } from '../chordpro';
import { chordsOverLyricsToChordPro, isChordLine, looksLikeChord } from '../fromText';

describe('chordsOverLyricsToChordPro', () => {
  it('reconhece acordes sem confundir com palavras', () => {
    expect(looksLikeChord('F#m7')).toBe(true);
    expect(looksLikeChord('D/F#')).toBe(true);
    expect(looksLikeChord('D7M')).toBe(true);
    expect(looksLikeChord('A4')).toBe(true);
    expect(looksLikeChord('Ele')).toBe(false);
    expect(looksLikeChord('E')).toBe(true);
    expect(isChordLine('( A A4 A A4 )')).toBe(true);
    expect(isChordLine('E quando a estrada terminou')).toBe(false);
  });

  it('junta acordes e letra pelas colunas e cria seções', () => {
    const cp = chordsOverLyricsToChordPro(['[Refrão]', '    G           D', 'Ô ô ô eis-me aqui rendido', '[Intro] A A4'].join('\n'));
    expect(cp).toContain('{c: Refrão}');
    expect(cp).toContain('Ô ô [G]ô eis-me aqu[D]i rendido');
    const sheet = parseChordPro(cp);
    expect(sheet.sections.map((s) => s.kind)).toEqual(['chorus', 'intro']);
    expect(sheet.sections[1].lines[0]).toEqual({ kind: 'chords', chords: ['A', 'A4'] });
  });

  it('espalha os acordes quando o alinhamento se perdeu', () => {
    const cp = chordsOverLyricsToChordPro(' D A\nMinha alma cansada desfaleceu');
    expect(cp.trim()).toBe('[D]Minha alma [A]cansada desfaleceu');
  });
});
