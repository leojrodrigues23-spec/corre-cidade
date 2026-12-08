import { View } from 'react-native';

import { groupIntoWords, type ChordLine, type ChordSheet } from '@/lib/chords/chordpro';
import { formatChord } from '@/lib/chords/notation';
import type { ChordNotation } from '@/store/preferences';
import { useTheme } from '@/theme';

import { Text } from '@/components/ui';

type Props = { sheet: ChordSheet; fontScale?: number; notation?: ChordNotation; showLabels?: boolean };

/**
 * Renderiza uma cifra parseada. Cada pedaço de texto vira uma coluna "acorde em cima / sílaba embaixo",
 * então o acorde fica exatamente sobre a sílaba onde foi escrito no ChordPro.
 * As linhas só quebram entre palavras.
 */
export function ChordSheetView({ sheet, fontScale = 1, notation = 'letters', showLabels = true }: Props) {
  const t = useTheme();
  const chordSize = Math.round(t.typography.chord.fontSize * fontScale);
  const lyricSize = Math.round(t.typography.lyric.fontSize * fontScale);
  const chordStyle = { fontFamily: t.fonts.bold, fontSize: chordSize, lineHeight: Math.round(chordSize * 1.35), color: t.colors.primary };
  const lyricStyle = { fontFamily: t.fonts.regular, fontSize: lyricSize, lineHeight: Math.round(lyricSize * 1.4), color: t.colors.text };

  const renderLine = (line: ChordLine, key: number) => {
    if (line.kind === 'empty') return <View key={key} style={{ height: lyricSize * 0.6 }} />;
    if (line.kind === 'chords') {
      return (
        <View key={key} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: chordSize * 1.1, marginBottom: 6 }}>
          {line.chords.map((c, i) => (
            <Text key={i} style={chordStyle}>
              {formatChord(c, notation)}
            </Text>
          ))}
        </View>
      );
    }
    const hasChords = line.segments.some((s) => s.chord);
    const words = groupIntoWords(line.segments);
    return (
      <View key={key} style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
        {words.map((word, wi) => (
          <View key={wi} style={{ flexDirection: 'row' }}>
            {word.map((piece, pi) => (
              <View key={pi}>
                {hasChords ? (
                  <Text style={[chordStyle, { height: chordStyle.lineHeight, paddingRight: piece.chord ? 6 : 0 }]}>
                    {piece.chord ? formatChord(piece.chord, notation) : '\u00A0'}
                  </Text>
                ) : null}
                <Text style={lyricStyle}>{piece.text.replace(/ /g, '\u00A0') || '\u00A0'}</Text>
              </View>
            ))}
          </View>
        ))}
      </View>
    );
  };

  return (
    <View style={{ gap: 18 }}>
      {sheet.sections.map((section, si) => (
        <View key={si}>
          {section.label && showLabels ? (
            <Text variant="overline" color="textMuted" style={{ marginBottom: 6 }}>
              {section.label.toUpperCase()}
            </Text>
          ) : null}
          {section.lines.map(renderLine)}
        </View>
      ))}
    </View>
  );
}
