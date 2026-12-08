import { groupIntoWords, parseChordPro, parseLine, transposeChordProText, transposeSheet } from '../chordpro';
import { chordToSolfege } from '../notation';

describe('parseLine', () => {
  it('posiciona o acorde no início da sílaba certa', () => {
    const line = parseLine('[G]Tua graça [D/F#]me encon[Em]trou');
    expect(line).toEqual({
      kind: 'lyrics',
      segments: [
        { chord: 'G', text: 'Tua graça ' },
        { chord: 'D/F#', text: 'me encon' },
        { chord: 'Em', text: 'trou' },
      ],
    });
  });

  it('mantém texto antes do primeiro acorde', () => {
    const line = parseLine('Eu [C]vou');
    expect(line).toEqual({
      kind: 'lyrics',
      segments: [
        { chord: null, text: 'Eu ' },
        { chord: 'C', text: 'vou' },
      ],
    });
  });

  it('reconhece linha só de acordes', () => {
    expect(parseLine('[G] [D/F#] [Em] [C]')).toEqual({ kind: 'chords', chords: ['G', 'D/F#', 'Em', 'C'] });
  });

  it('acorde no fim da linha', () => {
    const line = parseLine('manhã [G]');
    expect(line.kind).toBe('lyrics');
    if (line.kind === 'lyrics') expect(line.segments[1]).toEqual({ chord: 'G', text: '' });
  });
});

describe('parseChordPro', () => {
  const src = `{title: Graça que Alcança}
{artist: Ministério Nova Vida}
{key: G}
{c: Intro}
[G] [D/F#] [Em] [C]

{start_of_verse: Verso 1}
[G]Tua graça [D/F#]me encon[Em]trou
{end_of_verse}

{soc}
[G]Graça que al[D]cança
{eoc}`;

  it('lê metadados e seções', () => {
    const sheet = parseChordPro(src);
    expect(sheet.meta).toEqual({ title: 'Graça que Alcança', artist: 'Ministério Nova Vida', key: 'G' });
    expect(sheet.sections.map((s) => [s.label, s.kind])).toEqual([
      ['Intro', 'intro'],
      ['Verso 1', 'verse'],
      ['Refrão', 'chorus'],
    ]);
    expect(sheet.sections[0].lines).toEqual([{ kind: 'chords', chords: ['G', 'D/F#', 'Em', 'C'] }]);
  });

  it('transpõe a cifra parseada sem alterar o original', () => {
    const sheet = parseChordPro(src);
    const up = transposeSheet(sheet, 3, 'Bb');
    expect(up.sections[0].lines[0]).toEqual({ kind: 'chords', chords: ['Bb', 'F/A', 'Gm', 'Eb'] });
    expect(sheet.sections[0].lines[0]).toEqual({ kind: 'chords', chords: ['G', 'D/F#', 'Em', 'C'] });
    expect(up.meta.key).toBe('Bb');
  });

  it('transpõe o texto ChordPro bruto', () => {
    expect(transposeChordProText('[G]Tua [D/F#]graça', 2, 'A')).toBe('[A]Tua [E/G#]graça');
  });
});

describe('groupIntoWords', () => {
  it('mantém sílabas da mesma palavra juntas', () => {
    const line = parseLine('[G]Tua graça [D/F#]me encon[Em]trou');
    if (line.kind !== 'lyrics') throw new Error('esperava letra');
    const words = groupIntoWords(line.segments);
    expect(words.map((w) => w.map((p) => p.text).join(''))).toEqual(['Tua ', 'graça ', 'me ', 'encontrou']);
    expect(words[3]).toEqual([
      { chord: null, text: 'encon' },
      { chord: 'Em', text: 'trou' },
    ]);
    expect(words[2][0].chord).toBe('D/F#');
  });
});

describe('notação', () => {
  it('converte para Dó Ré Mi', () => {
    expect(chordToSolfege('D/F#')).toBe('Ré/Fá#');
    expect(chordToSolfege('Bbm7')).toBe('Sibm7');
    expect(chordToSolfege('G')).toBe('Sol');
  });
});
