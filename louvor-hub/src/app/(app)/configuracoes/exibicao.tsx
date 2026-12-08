import { RotateCcw } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { useMe } from '@/api';
import { StackHeader } from '@/components/navigation/StackHeader';
import { ChordSheetView } from '@/components/song/ChordSheetView';
import { Button, Card, Chip, ListGroup, ListRow, Screen, SectionHeader, SegmentedTabs, Switch, Text } from '@/components/ui';
import { parseChordPro } from '@/lib/chords/chordpro';
import {
  applyDisplayMode,
  DEFAULT_DISPLAY_BY_INSTRUMENT,
  DISPLAY_MODE_HINT,
  DISPLAY_MODE_SHORT,
  displayInstrument,
  resolveDisplayMode,
  type SongDisplayMode,
} from '@/lib/chords/display';
import { INSTRUMENTS } from '@/lib/roles';
import { usePreferences } from '@/store/preferences';
import { useTheme } from '@/theme';

const MODES: SongDisplayMode[] = ['full', 'lyrics', 'chords'];
const PREVIEW = parseChordPro('{c: Refrão}\n[G]Santo, [D]santo, [Em]santo é o [C]Senhor\n[G] [D] [C]');

/** Perfil → Como as músicas aparecem: modo por músico, tela da música e metrônomo. */
export default function DisplaySettingsScreen() {
  const t = useTheme();
  const me = useMe();
  const prefs = usePreferences();
  const byInstrument = prefs.songDisplayByInstrument;
  const modeOf = (i: string): SongDisplayMode => byInstrument[i] ?? DEFAULT_DISPLAY_BY_INSTRUMENT[i] ?? 'full';
  const mine = resolveDisplayMode(me.instruments, byInstrument, prefs.songViewAs);
  const asInstrument = displayInstrument(me.instruments, prefs.songViewAs);
  const preview = useMemo(() => applyDisplayMode(PREVIEW, mine), [mine]);

  return (
    <Screen>
      <StackHeader title="Como as músicas aparecem" />

      <Card padding={16} style={{ gap: 12 }}>
        <Text variant="bodySemibold" weight="bold">
          Você está vendo: {DISPLAY_MODE_SHORT[mine].toLowerCase()}
          {asInstrument ? ` (como ${asInstrument})` : ''}
        </Text>
        <Text variant="caption" color="textSecondary">
          {prefs.songViewAs
            ? 'Você escolheu um instrumento fixo.'
            : me.instruments.length
              ? `Pelas suas funções: ${me.instruments.join(', ')}. Quem toca e canta vê a cifra do instrumento.`
              : 'Você ainda não marcou suas funções; por isso aparece a cifra completa.'}
        </Text>
        <View style={{ borderRadius: t.radii.md, backgroundColor: t.colors.surfaceMuted, padding: 12 }}>
          <ChordSheetView sheet={preview} fontScale={prefs.chordFontScale} notation={prefs.chordNotation} showLabels={prefs.showSectionLabels} />
        </View>
        <Text variant="caption" weight="bold" color="textSecondary">
          Ver as músicas como
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <Chip label="Minhas funções" selected={!prefs.songViewAs} onPress={() => prefs.setSongViewAs(null)} />
          {INSTRUMENTS.map((i) => (
            <Chip key={i} label={i} selected={prefs.songViewAs === i} onPress={() => prefs.setSongViewAs(i)} />
          ))}
        </View>
      </Card>

      <SectionHeader variant="overline" title="Para cada músico" style={{ marginTop: 22, marginBottom: 8, marginLeft: 4 }} />
      <Text variant="caption" color="textMuted" style={{ marginLeft: 4, marginBottom: 10 }}>
        {MODES.map((m) => `${DISPLAY_MODE_SHORT[m]}: ${DISPLAY_MODE_HINT[m].toLowerCase()}`).join('  ·  ')}
      </Text>
      <View style={{ gap: 8 }}>
        {INSTRUMENTS.map((i) => (
          <Card key={i} padding={12} style={{ gap: 8 }}>
            <Text variant="bodySemibold" weight="bold">
              {i}
            </Text>
            <SegmentedTabs
              variant="light"
              value={modeOf(i)}
              onChange={(m) => prefs.setSongDisplay(i, m)}
              tabs={MODES.map((m) => ({ key: m, label: DISPLAY_MODE_SHORT[m] }))}
            />
          </Card>
        ))}
      </View>

      <SectionHeader variant="overline" title="Na tela da música" style={{ marginTop: 22, marginBottom: 8, marginLeft: 4 }} />
      <ListGroup>
        <ListRow
          title="Nome das partes"
          subtitle="Intro, Refrão, Ponte…"
          right={<Switch value={prefs.showSectionLabels} onValueChange={prefs.setShowSectionLabels} accessibilityLabel="Mostrar nome das partes" />}
        />
        <ListRow
          title="Tamanho da letra"
          value={`${Math.round(prefs.chordFontScale * 100)}%`}
          right={
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <SmallButton label="A−" onPress={() => prefs.setChordFontScale(prefs.chordFontScale - 0.1)} />
              <SmallButton label="A+" onPress={() => prefs.setChordFontScale(prefs.chordFontScale + 0.1)} />
            </View>
          }
        />
        <ListRow
          title="Notação dos acordes"
          right={
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Chip label="C D E" selected={prefs.chordNotation === 'letters'} onPress={() => prefs.setChordNotation('letters')} />
              <Chip label="Dó Ré Mi" selected={prefs.chordNotation === 'solfege'} onPress={() => prefs.setChordNotation('solfege')} />
            </View>
          }
        />
      </ListGroup>

      <SectionHeader variant="overline" title="Metrônomo" style={{ marginTop: 22, marginBottom: 8, marginLeft: 4 }} />
      <Card padding={14} style={{ gap: 12 }}>
        <Text variant="caption" weight="bold" color="textSecondary">
          Tempos por compasso
        </Text>
        <SegmentedTabs
          variant="light"
          value={String(prefs.metronomeBeats) as '2' | '3' | '4' | '6'}
          onChange={(v) => prefs.setMetronome({ metronomeBeats: Number(v) })}
          tabs={(['2', '3', '4', '6'] as const).map((k) => ({ key: k, label: `${k}/4` }))}
        />
        <Text variant="caption" weight="bold" color="textSecondary">
          Volume do clique
        </Text>
        <SegmentedTabs
          variant="light"
          value={prefs.metronomeVolume <= 0.4 ? 'low' : prefs.metronomeVolume <= 0.7 ? 'mid' : 'high'}
          onChange={(v) => prefs.setMetronome({ metronomeVolume: v === 'low' ? 0.35 : v === 'mid' ? 0.6 : 0.9 })}
          tabs={[
            { key: 'low', label: 'Baixo' },
            { key: 'mid', label: 'Médio' },
            { key: 'high', label: 'Alto' },
          ]}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text variant="bodySemibold">Acentuar o 1º tempo</Text>
            <Text variant="caption" color="textMuted">
              Clique mais forte no começo do compasso
            </Text>
          </View>
          <Switch value={prefs.metronomeAccent} onValueChange={(v) => prefs.setMetronome({ metronomeAccent: v })} accessibilityLabel="Acentuar o primeiro tempo" />
        </View>
      </Card>

      <Button label="Voltar ao padrão" icon={RotateCcw} variant="muted" fullWidth style={{ marginTop: 22 }} onPress={prefs.resetSongDisplay} />
      <Text variant="caption" color="textMuted" align="center" style={{ marginTop: 8 }}>
        Padrão: Vocal vê só a letra; os instrumentos veem a cifra completa.
      </Text>
    </Screen>
  );
}

function SmallButton({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label === 'A+' ? 'Aumentar letra' : 'Diminuir letra'}
      style={({ pressed }) => ({ width: 38, height: 34, borderRadius: 10, backgroundColor: t.colors.surfaceMuted, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
    >
      <Text variant="bodySemibold" weight="bold" style={{ fontSize: 14 }}>
        {label}
      </Text>
    </Pressable>
  );
}
