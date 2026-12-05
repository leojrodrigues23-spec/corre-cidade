import {
  noteToPitchClass,
  parseChord,
  semitonesBetween,
  spellingForKey,
  transpose,
  transposeKey,
} from '../transpose';

describe('parseChord', () => {
  it('separa raiz, qualidade e baixo', () => {
    expect(parseChord('D/F#')).toEqual({ root: 'D', quality: '', bass: 'F#' });
    expect(parseChord('Bbmaj7')).toEqual({ root: 'Bb', quality: 'maj7', bass: null });
    expect(parseChord('C#m7(b5)')).toEqual({ root: 'C#', quality: 'm7(b5)', bass: null });
    expect(parseChord('C6/9')).toEqual({ root: 'C', quality: '6/9', bass: null });
  });

  it('aceita ♯ e ♭', () => {
    expect(parseChord('E♭m')).toEqual({ root: 'Eb', quality: 'm', bass: null });
  });

  it('rejeita o que não é acorde', () => {
    expect(parseChord('Hm')).toBeNull();
    expect(parseChord('')).toBeNull();
    expect(parseChord('x y')).toBeNull();
  });
});

describe('noteToPitchClass', () => {
  it('converte notas com acidentes', () => {
    expect(noteToPitchClass('C')).toBe(0);
    expect(noteToPitchClass('C#')).toBe(1);
    expect(noteToPitchClass('Db')).toBe(1);
    expect(noteToPitchClass('Cb')).toBe(11);
    expect(noteToPitchClass('B#')).toBe(0);
    expect(noteToPitchClass('Z')).toBeNull();
  });
});

describe('transpose', () => {
  it('transpõe acordes maiores simples', () => {
    expect(transpose('C', 2)).toBe('D');
    expect(transpose('G', 5)).toBe('C');
    expect(transpose('A', 3)).toBe('C');
  });

  it('aceita semitons negativos e maiores que 12', () => {
    expect(transpose('D', -2)).toBe('C');
    expect(transpose('C', -1)).toBe('B');
    expect(transpose('E', 14)).toBe('F#');
    expect(transpose('G', 0)).toBe('G');
  });

  it('preserva a qualidade do acorde', () => {
    expect(transpose('Em', 2)).toBe('F#m');
    expect(transpose('G7', 2)).toBe('A7');
    expect(transpose('Cmaj7', 2)).toBe('Dmaj7');
    expect(transpose('Dsus4', 2)).toBe('Esus4');
    expect(transpose('Asus2', 2)).toBe('Bsus2');
    expect(transpose('Cadd9', 2)).toBe('Dadd9');
    expect(transpose('Bdim', 1)).toBe('C' + 'dim');
    expect(transpose('F#m7(b5)', 2)).toBe('G#m7(b5)');
    expect(transpose('Caug', 4)).toBe('Eaug');
    expect(transpose('C6/9', 2)).toBe('D6/9');
  });

  it('transpõe o baixo de acordes invertidos', () => {
    expect(transpose('D/F#', 2)).toBe('E/G#');
    expect(transpose('G/B', 2)).toBe('A/C#');
    expect(transpose('C/E', -1)).toBe('B/D#');
    expect(transpose('Am7/G', 3)).toBe('Cm7/Bb');
  });

  it('usa bemol quando o tom de destino é de bemóis', () => {
    // G → Bb (+3): D/F# vira F/A, Em vira Gm, C vira Eb
    expect(transpose('G', 3, 'Bb')).toBe('Bb');
    expect(transpose('D/F#', 3, 'Bb')).toBe('F/A');
    expect(transpose('Em', 3, 'Bb')).toBe('Gm');
    expect(transpose('C', 3, 'Bb')).toBe('Eb');
    expect(transpose('A', 1, 'F')).toBe('Bb');
    expect(transpose('C#m', 0, 'Dm')).toBe('Dbm');
    expect(transpose('G#', 0, 'Eb')).toBe('Ab');
  });

  it('usa sustenido quando o tom de destino é de sustenidos', () => {
    expect(transpose('Bb', 0, 'E')).toBe('A#');
    expect(transpose('Db', 0, 'A')).toBe('C#');
    expect(transpose('G', 4, 'B')).toBe('B');
    expect(transpose('D/F#', 4, 'B')).toBe('F#/A#');
    expect(transpose('Eb/G', 0, 'F#m')).toBe('D#/G');
  });

  it('usa grafia neutra (C#, Eb, F#, G#, Bb) sem tom de destino', () => {
    expect(transpose('C', 1)).toBe('C#');
    expect(transpose('C', 3)).toBe('Eb');
    expect(transpose('C', 6)).toBe('F#');
    expect(transpose('C', 8)).toBe('G#');
    expect(transpose('C', 10)).toBe('Bb');
  });

  it('normaliza ♯/♭ unicode', () => {
    expect(transpose('B♭', 2)).toBe('C');
    expect(transpose('F♯m', 1)).toBe('Gm');
  });

  it('devolve o texto intacto quando não é acorde', () => {
    expect(transpose('N.C.', 2)).toBe('N.C.');
    expect(transpose('x', 2)).toBe('x');
  });
});

describe('tons', () => {
  it('transpõe tons com grafia convencional', () => {
    expect(transposeKey('G', 3)).toBe('Bb');
    expect(transposeKey('G', -1)).toBe('F#');
    expect(transposeKey('C', 1)).toBe('Db');
    expect(transposeKey('Em', 1)).toBe('Fm');
    expect(transposeKey('Am', 4)).toBe('C#m');
    expect(transposeKey('bb', 2)).toBe('C');
  });

  it('calcula a distância entre tons', () => {
    expect(semitonesBetween('G', 'Bb')).toBe(3);
    expect(semitonesBetween('A', 'G')).toBe(10);
    expect(semitonesBetween('Em', 'Gm')).toBe(3);
  });

  it('decide a grafia pelo tom', () => {
    expect(spellingForKey('F')).toBe('flat');
    expect(spellingForKey('Dm')).toBe('flat');
    expect(spellingForKey('E')).toBe('sharp');
    expect(spellingForKey('C')).toBe('neutral');
    expect(spellingForKey(undefined)).toBe('neutral');
  });
});
