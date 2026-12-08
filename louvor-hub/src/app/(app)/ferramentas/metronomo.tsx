import { useFocusEffect } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { Hand, Minus, Pause, Play, Plus } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { StackHeader } from '@/components/navigation/StackHeader';
import { Card, Chip, Screen, SectionHeader, Switch, Text } from '@/components/ui';
import { BPM_MAX, BPM_MIN, clampBpm, tapTempo, useMetronome } from '@/lib/metronome';
import { usePreferences } from '@/store/preferences';
import { useTheme } from '@/theme';

const METERS = [
  { beats: 2, label: '2/4' },
  { beats: 3, label: '3/4' },
  { beats: 4, label: '4/4' },
  { beats: 5, label: '5/4' },
  { beats: 6, label: '6/8' },
  { beats: 7, label: '7/8' },
  { beats: 9, label: '9/8' },
  { beats: 12, label: '12/8' },
];
const SUBDIVISIONS = [
  { n: 1, label: 'Só o tempo', icon: '♩' },
  { n: 2, label: 'Colcheias', icon: '♫' },
  { n: 3, label: 'Tercinas', icon: '3' },
  { n: 4, label: 'Semicolcheias', icon: '♬' },
];
const VOLUMES = [
  { v: 0.4, label: 'Baixo' },
  { v: 0.7, label: 'Médio' },
  { v: 1, label: 'Alto' },
];

/** Nome clássico do andamento. */
function tempoName(bpm: number) {
  if (bpm < 50) return 'Largo';
  if (bpm < 66) return 'Adagio';
  if (bpm < 76) return 'Andante';
  if (bpm < 108) return 'Moderato';
  if (bpm < 132) return 'Allegro';
  if (bpm < 168) return 'Vivace';
  return 'Presto';
}

/** Ferramentas → Metrônomo: tap tempo, compassos, subdivisões, acento e volume. */
export default function MetronomeScreen() {
  const t = useTheme();
  const prefs = usePreferences();
  const bpm = prefs.toolBpm;
  const setBpm = (v: number) => prefs.setToolMetronome({ toolBpm: clampBpm(v) });
  // lê o valor atual do armazenamento (o botão segurado repete sem esperar a tela redesenhar)
  const nudge = (d: number) => () => prefs.setToolMetronome({ toolBpm: clampBpm(usePreferences.getState().toolBpm + d) });
  const [running, setRunning] = useState(false);
  useKeepAwake();
  useFocusEffect(useCallback(() => () => setRunning(false), []));

  const beat = useMetronome({
    bpm,
    beatsPerBar: prefs.metronomeBeats,
    accent: prefs.metronomeAccent,
    volume: prefs.metronomeVolume,
    running,
    subdivision: prefs.toolSubdivision,
  });

  // Tap tempo
  const taps = useRef<number[]>([]);
  const [tapCount, setTapCount] = useState(0);
  const tap = () => {
    const r = tapTempo(taps.current, Date.now() / 1000);
    taps.current = r.taps;
    setTapCount(r.taps.length);
    if (r.bpm) setBpm(Math.round(r.bpm));
  };
  useEffect(() => {
    if (!tapCount) return;
    const id = setTimeout(() => setTapCount(0), 2200);
    return () => clearTimeout(id);
  }, [tapCount]);

  const beats = prefs.metronomeBeats;
  return (
    <Screen>
      <StackHeader title="Metrônomo" />

      <Card padding={18} style={{ gap: 18, alignItems: 'center' }}>
        {/* Tempos do compasso */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, minHeight: 34 }}>
          {Array.from({ length: beats }, (_, i) => {
            const accent = i === 0 && prefs.metronomeAccent;
            const lit = beat === i;
            return (
              <View
                key={i}
                style={{
                  width: beats > 8 ? 22 : 30,
                  height: beats > 8 ? 22 : 30,
                  borderRadius: 15,
                  borderWidth: 2,
                  borderColor: accent ? t.colors.cifraClub : t.colors.primary,
                  backgroundColor: lit ? (accent ? t.colors.cifraClub : t.colors.primary) : 'transparent',
                  transform: [{ scale: lit ? 1.12 : 1 }],
                }}
              />
            );
          })}
        </View>

        {/* BPM */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <RepeatButton icon={Minus} label="Diminuir 1 BPM" onPress={nudge(-1)} />
          <View style={{ alignItems: 'center', minWidth: 140 }}>
            <Text style={{ fontFamily: t.fonts.extrabold, fontSize: 72, lineHeight: 80, color: t.colors.text }}>{bpm}</Text>
            <Text variant="caption" color="textMuted">
              BPM · {tempoName(bpm)}
            </Text>
          </View>
          <RepeatButton icon={Plus} label="Aumentar 1 BPM" onPress={nudge(1)} />
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
          <Chip label="−10" onPress={() => setBpm(bpm - 10)} />
          <Chip label="−5" onPress={() => setBpm(bpm - 5)} />
          <Chip label="Metade" onPress={() => setBpm(Math.round(bpm / 2))} />
          <Chip label="Dobro" onPress={() => setBpm(bpm * 2)} />
          <Chip label="+5" onPress={() => setBpm(bpm + 5)} />
          <Chip label="+10" onPress={() => setBpm(bpm + 10)} />
        </View>

        {/* Play + Tap */}
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Pressable
            onPress={() => setRunning((r) => !r)}
            accessibilityRole="button"
            accessibilityLabel={running ? 'Parar o metrônomo' : 'Ligar o metrônomo'}
            style={({ pressed }) => ({
              width: 84,
              height: 84,
              borderRadius: 42,
              backgroundColor: t.colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.7 : 1,
            })}
          >
            {running ? <Pause size={34} color="#FFFFFF" fill="#FFFFFF" /> : <Play size={34} color="#FFFFFF" fill="#FFFFFF" style={{ marginLeft: 4 }} />}
          </Pressable>
          <Pressable
            onPressIn={tap}
            accessibilityRole="button"
            accessibilityLabel="Tap tempo: toque no ritmo da música"
            style={({ pressed }) => ({
              width: 84,
              height: 84,
              borderRadius: 42,
              borderWidth: 2,
              borderColor: t.colors.primary,
              backgroundColor: pressed ? t.colors.primarySoft : t.colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
            })}
          >
            <Hand size={24} color={t.colors.primary} />
            <Text variant="caption" color="primary" weight="bold">
              TAP
            </Text>
          </Pressable>
        </View>
        <Text variant="caption" color="textMuted" align="center">
          {tapCount === 1 ? 'Continue tocando no ritmo…' : tapCount > 1 ? `Tap: ${tapCount} toques` : 'Toque em TAP no ritmo da música para descobrir o BPM.'}
        </Text>
      </Card>

      <SectionHeader variant="overline" title="Compasso" style={{ marginTop: 22, marginBottom: 8, marginLeft: 4 }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {METERS.map((m) => (
          <Chip key={m.beats} label={m.label} selected={beats === m.beats} onPress={() => prefs.setMetronome({ metronomeBeats: m.beats })} />
        ))}
      </View>

      <SectionHeader variant="overline" title="Subdivisão" style={{ marginTop: 18, marginBottom: 8, marginLeft: 4 }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {SUBDIVISIONS.map((s) => (
          <Chip key={s.n} label={`${s.icon}  ${s.label}`} selected={prefs.toolSubdivision === s.n} onPress={() => prefs.setToolMetronome({ toolSubdivision: s.n })} />
        ))}
      </View>

      <SectionHeader variant="overline" title="Som" style={{ marginTop: 18, marginBottom: 8, marginLeft: 4 }} />
      <Card padding={14} style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text variant="bodySemibold">Acentuar o 1º tempo</Text>
            <Text variant="caption" color="textMuted">
              Clique mais agudo no começo de cada compasso
            </Text>
          </View>
          <Switch value={prefs.metronomeAccent} onValueChange={(v) => prefs.setMetronome({ metronomeAccent: v })} accessibilityLabel="Acentuar o 1º tempo" />
        </View>
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
          <Text variant="bodySemibold" style={{ flex: 1 }}>
            Volume
          </Text>
          {VOLUMES.map((v) => (
            <Chip key={v.label} label={v.label} selected={Math.abs(prefs.metronomeVolume - v.v) < 0.05} onPress={() => prefs.setMetronome({ metronomeVolume: v.v })} />
          ))}
        </View>
      </Card>
      <Text variant="caption" color="textMuted" style={{ marginTop: 14, marginHorizontal: 4 }}>
        De {BPM_MIN} a {BPM_MAX} BPM. Compasso, acento e volume valem também para o metrônomo de cada música. No celular, deixe o volume de mídia alto e o modo silencioso não corta o clique.
      </Text>
    </Screen>
  );
}

function RepeatButton({ icon: Icon, label, onPress }: { icon: typeof Plus; label: string; onPress: () => void }) {
  const t = useTheme();
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);
  return (
    <Pressable
      onPress={onPress}
      onLongPress={() => {
        stop();
        timer.current = setInterval(onPress, 70);
      }}
      onPressOut={stop}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => ({ width: 52, height: 52, borderRadius: 16, backgroundColor: t.colors.surfaceMuted, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
    >
      <Icon size={22} color={t.colors.text} strokeWidth={2.4} />
    </Pressable>
  );
}
