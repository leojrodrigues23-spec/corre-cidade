/**
 * Converte cifra no formato "acorde em cima da letra" (o que se copia de sites e
 * do WhatsApp) para ChordPro:
 *
 *   [Refrão]                       {c: Refrão}
 *       G           D         →    [G]Ô ô ô eis-me [D]aqui
 *   Ô ô ô eis-me aqui
 *
 * Quando o alinhamento se perdeu (espaços colapsados), espalha os acordes pelas
 * palavras da linha de baixo.
 */

const ROOT = /^[A-G](?:#|b|♯|♭)?/;
const QUALITY = /^(?:m|M|maj|min|dim|aug|sus|add|º|°|\+|-|[0-9]|\(|\)|#|b|♯|♭|7M)*$/;

/** Acorde "de verdade" (mais rígido que isChord, para não confundir com palavras como "Ele"). */
export function looksLikeChord(token: string): boolean {
  const t = token.trim();
  if (!t) return false;
  const [main, bass, extra] = t.split('/');
  if (extra !== undefined) return false;
  const root = ROOT.exec(main);
  if (!root) return false;
  if (!QUALITY.test(main.slice(root[0].length))) return false;
  if (bass !== undefined && !/^[A-G](?:#|b|♯|♭)?$/.test(bass)) return false;
  return true;
}

const DECOR = /^(?:\(|\)|\||x\d+|\d+x|-|–)$/i;

type Tok = { text: string; col: number };
function tokens(line: string): Tok[] {
  const out: Tok[] = [];
  const re = /\S+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) out.push({ text: m[0], col: m.index });
  return out;
}

/** Linha só de acordes (aceita parênteses, barras e "x2"). */
export function isChordLine(line: string): boolean {
  const toks = tokens(line.replace(/[()|]/g, ' '));
  if (toks.length === 0) return false;
  return toks.every((t) => looksLikeChord(t.text) || DECOR.test(t.text)) && toks.some((t) => looksLikeChord(t.text));
}

function chordTokens(line: string): Tok[] {
  return tokens(line.replace(/[()|]/g, ' ')).filter((t) => looksLikeChord(t.text));
}

const SECTION = /^\s*\[([^\]]+)\]\s*(.*)$/;

function chordsOnly(chords: string[]): string {
  return chords.map((c) => `[${c}]`).join(' ');
}

/** Espalha os acordes pelas palavras quando as colunas não são confiáveis. */
function spread(chords: Tok[], lyric: string): string {
  const words = tokens(lyric);
  if (words.length === 0) return chordsOnly(chords.map((c) => c.text));
  const at = new Map<number, string[]>();
  chords.forEach((c, i) => {
    const w = chords.length === 1 ? 0 : Math.min(words.length - 1, Math.round((i * words.length) / chords.length));
    at.set(w, [...(at.get(w) ?? []), c.text]);
  });
  let out = '';
  let last = 0;
  words.forEach((w, i) => {
    out += lyric.slice(last, w.col);
    for (const c of at.get(i) ?? []) out += `[${c}]`;
    out += w.text;
    last = w.col + w.text.length;
  });
  return tidy(out + lyric.slice(last));
}

/** Junta a linha de acordes com a letra usando as colunas. */
function merge(chordLine: string, lyric: string): string {
  const chords = chordTokens(chordLine);
  if (chords.length === 0) return lyric;
  const lyricLen = lyric.trimEnd().length;
  const chordSpan = chords[chords.length - 1].col;
  // espaços colapsados: acordes amontoados no começo de uma letra comprida
  const tight = chords.every((c, i) => i === 0 || c.col - (chords[i - 1].col + chords[i - 1].text.length) <= 1);
  const collapsed = tight && (chords[0].col === 1 || (chords.length > 1 && chordSpan < lyricLen * 0.4));
  if (collapsed) return spread(chords, lyric);

  const padded = lyric.padEnd(chordSpan, ' ');
  let out = '';
  let last = 0;
  for (const c of chords) {
    const col = Math.min(c.col, padded.length);
    out += padded.slice(last, col) + `[${c.text}]`;
    last = col;
  }
  return tidy(out + padded.slice(last));
}

/** Tira espaços sobrando (recuo da letra, espaços duplos) sem mudar onde os acordes caem. */
function tidy(line: string): string {
  return line
    .replace(/\s+$/, '')
    .replace(/ {2,}/g, ' ')
    .replace(/^((?:\[[^\]]*\])*) +/, '$1');
}

/**
 * Converte texto com acordes em cima da letra para ChordPro.
 * Seções no formato [Refrão] viram {c: Refrão}; "[Intro] A A4" vira seção + linha de acordes.
 */
export function chordsOverLyricsToChordPro(text: string): string {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let pendingChords: string | null = null;

  const flushChords = () => {
    if (pendingChords !== null) {
      out.push(chordsOnly(chordTokens(pendingChords).map((c) => c.text)));
      pendingChords = null;
    }
  };

  for (const raw of lines) {
    const line = raw.replace(/\t/g, '    ').replace(/\s+$/, '');
    if (!line.trim()) continue;

    const section = SECTION.exec(line);
    if (section && !looksLikeChord(section[1])) {
      flushChords();
      if (out.length) out.push('');
      out.push(`{c: ${section[1].trim()}}`);
      if (section[2].trim()) {
        if (isChordLine(section[2])) out.push(chordsOnly(chordTokens(section[2]).map((c) => c.text)));
        else out.push(section[2].trim());
      }
      continue;
    }

    if (isChordLine(line)) {
      // duas linhas de acordes seguidas: a primeira fica sozinha
      flushChords();
      pendingChords = line;
      continue;
    }

    if (pendingChords !== null) {
      out.push(merge(pendingChords, line));
      pendingChords = null;
    } else {
      out.push(tidy(line));
    }
  }
  flushChords();
  return out.join('\n').trim() + '\n';
}
