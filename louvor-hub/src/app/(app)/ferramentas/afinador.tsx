import { useFocusEffect } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { Mic, MicOff, Minus, Plus } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, View } from 'react-native';

import { StackHeader } from '@/components/navigation/StackHeader';
import { Button, Card, Chip, Screen, SectionHeader, Text } from '@/components/ui';
import { closestString, resolveTuner, searchRange, TUNER_INSTRUMENTS } from '@/lib/tuner/instruments';
import { centsBetween, detectPitch, midiName, midiToFreq, nearestNote, noteToMidi } from '@/lib/tuner/pitch';
import { useMicrophone } from '@/lib/tuner/useMicrophone';
import { usePreferences } from '@/store/preferences';
import { useTheme } from '@/theme';

/** Margem para considerar "afinado", em cents. */
const IN_TUNE = 3;

type Reading = { freq: number; midi: number; cents: number; stringIndex: number | null };

function frameSizeFor(sampleRate: number, minFreq: number) {
  const need = (sampleRate / minFreq) * 3;
  let n = 2048;
  while (n < need && n < 16384) n *= 2;
  return n;
}

/** Ferramentas → Afinador: cromático ou por instrumento (corda a corda), pelo microfone. */
export default function TunerScreen() {
  const t = useTheme();
  const prefs = usePreferences();
  const { inst, set, tuning } = resolveTuner(prefs.tuner);
  const a4 = prefs.tunerA4;
  const notes = tuning.notes;
  // cordas em ordem de exibição: da mais grave para a mais aguda
  const order = notes.map((n, i) => ({ n, i, midi: noteToMidi(n) })).sort((x, y) => x.midi - y.midi);

  const [on, setOn] = useState(false);
  const [locked, setLocked] = useState<number | null>(null); // corda escolhida à mão (null = automático)
  const [reading, setReading] = useState<Reading | null>(null);
  const mic = useMicrophone(on);
  useKeepAwake();

  // Sai da tela (ou troca de aba): desliga o microfone
  useFocusEffect(useCallback(() => () => setOn(false), []));

  const history = useRef<number[]>([]);

  useEffect(() => {
    if (mic.state !== 'on') return;
    const { minFreq, maxFreq } = locked !== null ? searchRange([notes[locked]], a4) : searchRange(notes, a4);
    const id = setInterval(() => {
      const probe = mic.read(2048);
      if (!probe) return;
      const frame = mic.read(frameSizeFor(probe.sampleRate, minFreq));
      if (!frame) return;
      const r = detectPitch(frame.samples, frame.sampleRate, minFreq, maxFreq);
      if (!r || r.clarity < 0.86) {
        if (history.current.length) history.current = history.current.slice(1);
        return;
      }
      // mediana das últimas leituras: tira as "pulinhas" do ataque da corda
      const h = [...history.current, r.freq].slice(-5);
      // nota mudou muito (outra corda): recomeça o histórico
      const last = history.current[history.current.length - 1];
      history.current = last && Math.abs(centsBetween(r.freq, last)) > 80 ? [r.freq] : h;
      const sorted = [...history.current].sort((x, y) => x - y);
      const freq = sorted[sorted.length >> 1];
      if (notes.length) {
        const idx = locked ?? closestString(notes, freq, a4).index;
        const target = noteToMidi(notes[idx]);
        setReading({ freq, midi: target, cents: centsBetween(freq, midiToFreq(target, a4)), stringIndex: idx });
      } else {
        const n = nearestNote(freq, a4);
        setReading({ freq, midi: n.midi, cents: n.cents, stringIndex: null });
      }
    }, 70);
    return () => clearInterval(id);
  }, [mic.state, mic, notes, a4, locked]);

  // agulha animada
  const [needle] = useState(() => new Animated.Value(0));
  const fresh = reading !== null;
  const cents = reading ? reading.cents : 0;
  useEffect(() => {
    Animated.spring(needle, { toValue: Math.max(-50, Math.min(50, cents)), useNativeDriver: false, speed: 18, bounciness: 2 }).start();
  }, [cents, needle]);
  // apaga a leitura depois de um tempo sem som
  useEffect(() => {
    if (!reading) return;
    const id = setTimeout(() => setReading(null), 1500);
    return () => clearTimeout(id);
  }, [reading]);

  const inTune = fresh && Math.abs(cents) <= IN_TUNE;
  const tone = !fresh ? t.colors.textMuted : inTune ? t.colors.success : Math.abs(cents) <= 15 ? t.colors.warning : t.colors.danger;
  const note = reading ? midiName(reading.midi) : null;
  const [meterWidth, setMeterWidth] = useState(1);

  const status = !on
    ? 'Ligue o microfone e toque uma corda'
    : mic.state === 'denied'
      ? 'Sem permissão para o microfone'
      : mic.state === 'error'
        ? 'Não deu para abrir o microfone'
        : mic.state === 'starting'
          ? 'Abrindo o microfone…'
          : !fresh
            ? locked !== null
              ? `Toque a corda ${notes[locked]}`
              : 'Toque uma corda'
            : inTune
              ? 'Afinado!'
              : cents < 0
                ? `Baixo — aperte a corda (${Math.round(Math.abs(cents))} cents)`
                : `Alto — afrouxe a corda (${Math.round(cents)} cents)`;

  const pick = (patch: Partial<typeof prefs.tuner>) => {
    setLocked(null);
    setReading(null);
    history.current = [];
    prefs.setTuner(patch);
  };

  return (
    <Screen>
      <StackHeader title="Afinador" />

      <Card padding={18} style={{ gap: 14, alignItems: 'center' }}>
        <Text variant="caption" color="textMuted">
          {inst.label}
          {set.strings ? ` · ${set.strings} cordas` : ''}
          {tuning.notes.length ? ` · ${tuning.label}` : ''} · Lá = {a4} Hz
        </Text>

        {/* Nota */}
        <View style={{ alignItems: 'center', minHeight: 112, justifyContent: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <Text style={{ fontFamily: t.fonts.extrabold, fontSize: 84, lineHeight: 92, color: tone }}>{note ? note.name.replace('#', '') : '–'}</Text>
            {note ? (
              <View style={{ marginTop: 12, marginLeft: 2 }}>
                <Text style={{ fontFamily: t.fonts.bold, fontSize: 26, lineHeight: 30, color: tone }}>{note.name.includes('#') ? '♯' : ' '}</Text>
                <Text variant="bodySemibold" color="textMuted">
                  {note.octave}
                </Text>
              </View>
            ) : null}
          </View>
          <Text variant="bodySemibold" color="textSecondary">
            {note ? note.solfege : ' '}
          </Text>
        </View>

        {/* Medidor de cents */}
        <View style={{ width: '100%', maxWidth: 520 }} onLayout={(e) => setMeterWidth(e.nativeEvent.layout.width || 1)}>
          <View style={{ height: 56, justifyContent: 'center' }}>
            {Array.from({ length: 21 }, (_, i) => {
              const c = -50 + i * 5;
              const major = c % 25 === 0;
              return (
                <View
                  key={c}
                  style={{
                    position: 'absolute',
                    left: ((c + 50) / 100) * meterWidth - 1,
                    top: major ? 8 : 16,
                    width: 2,
                    height: major ? 40 : 24,
                    borderRadius: 1,
                    backgroundColor: c === 0 ? t.colors.success : t.colors.border,
                  }}
                />
              );
            })}
            {/* faixa "afinado" */}
            <View
              style={{
                position: 'absolute',
                left: ((50 - IN_TUNE) / 100) * meterWidth,
                width: ((2 * IN_TUNE) / 100) * meterWidth,
                top: 4,
                height: 48,
                borderRadius: 4,
                backgroundColor: t.colors.successSoft,
                opacity: 0.8,
              }}
            />
            <Animated.View
              style={{
                position: 'absolute',
                top: 0,
                width: 4,
                height: 56,
                borderRadius: 2,
                backgroundColor: tone,
                transform: [{ translateX: needle.interpolate({ inputRange: [-50, 50], outputRange: [-2, meterWidth - 2] }) }],
              }}
            />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
            <Text variant="caption" color="textMuted">
              −50
            </Text>
            <Text variant="caption" color="textMuted">
              0
            </Text>
            <Text variant="caption" color="textMuted">
              +50
            </Text>
          </View>
        </View>

        <Text variant="h3" weight="bold" style={{ color: tone, textAlign: 'center' }}>
          {status}
        </Text>
        <Text variant="caption" color="textMuted">
          {reading ? `${reading.freq.toFixed(2).replace('.', ',')} Hz · alvo ${midiToFreq(reading.midi, a4).toFixed(2).replace('.', ',')} Hz · ${cents >= 0 ? '+' : '−'}${Math.abs(cents).toFixed(1).replace('.', ',')} cents` : ' '}
        </Text>

        {/* Cordas */}
        {notes.length ? (
          <View style={{ width: '100%', gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 8 }}>
              {order.map(({ n, i, midi }) => {
                const active = reading?.stringIndex === i;
                const isLocked = locked === i;
                const { name, octave } = midiName(midi);
                return (
                  <Pressable
                    key={`${n}-${i}`}
                    onPress={() => {
                      history.current = [];
                      setLocked(isLocked ? null : i);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isLocked }}
                    accessibilityLabel={`Corda ${notes.length - i}, ${n}${isLocked ? ', escolhida' : ''}`}
                    style={({ pressed }) => ({
                      width: 50,
                      height: 50,
                      borderRadius: 25,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 2,
                      borderColor: isLocked ? t.colors.primary : active ? tone : t.colors.border,
                      backgroundColor: active && inTune ? t.colors.successSoft : isLocked ? t.colors.primarySoft : t.colors.surface,
                      opacity: pressed ? 0.7 : 1,
                    })}
                  >
                    <Text variant="bodySemibold" weight="bold" style={{ color: active ? tone : t.colors.text }}>
                      {name}
                      <Text variant="caption" color="textMuted">
                        {octave}
                      </Text>
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text variant="caption" color="textMuted" align="center">
              {locked === null ? 'Automático: o afinador descobre qual corda você está tocando. Toque numa corda acima para fixar.' : 'Corda fixa — toque nela de novo para voltar ao automático.'}
            </Text>
          </View>
        ) : null}

        <Button
          label={on ? 'Desligar o microfone' : 'Ligar o afinador'}
          icon={on ? MicOff : Mic}
          variant={on ? 'muted' : 'primary'}
          fullWidth
          onPress={() => {
            setReading(null);
            history.current = [];
            setOn((v) => !v);
          }}
        />
        {mic.state === 'denied' ? (
          <Text variant="caption" color="danger" align="center">
            Libere o microfone para o Louvor Hub nas configurações do aparelho (ou do navegador) e tente de novo.
          </Text>
        ) : null}
      </Card>

      {/* Instrumento */}
      <SectionHeader variant="overline" title="Instrumento" style={{ marginTop: 22, marginBottom: 8, marginLeft: 4 }} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: 2 }}>
        {TUNER_INSTRUMENTS.map((i) => (
          <Chip key={i.key} label={i.label} selected={inst.key === i.key} onPress={() => pick({ instrument: i.key, strings: i.sets[0].strings, tuning: i.sets[0].tunings[0].key })} />
        ))}
      </ScrollView>

      {inst.sets.length > 1 || set.strings ? (
        <>
          <SectionHeader variant="overline" title="Número de cordas" style={{ marginTop: 18, marginBottom: 8, marginLeft: 4 }} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {inst.sets.map((s) => (
              <Chip key={s.strings} label={`${s.strings} cordas`} selected={set.strings === s.strings} onPress={() => pick({ strings: s.strings, tuning: s.tunings[0].key })} />
            ))}
          </View>
        </>
      ) : null}

      {set.tunings.length > 1 ? (
        <>
          <SectionHeader variant="overline" title="Afinação" style={{ marginTop: 18, marginBottom: 8, marginLeft: 4 }} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {set.tunings.map((tu) => (
              <Chip key={tu.key} label={`${tu.label} · ${tu.notes.map((n) => n.replace(/-?\d+$/, '')).join(' ')}`} selected={tuning.key === tu.key} onPress={() => pick({ tuning: tu.key })} />
            ))}
          </View>
        </>
      ) : null}

      <SectionHeader variant="overline" title="Referência" style={{ marginTop: 18, marginBottom: 8, marginLeft: 4 }} />
      <Card padding={14} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text variant="bodySemibold">Lá (A4) = {a4} Hz</Text>
          <Text variant="caption" color="textMuted">
            O padrão é 440 Hz. Mude só se a banda (ou o teclado) usa outra referência.
          </Text>
        </View>
        <RoundButton icon={Minus} label="Diminuir a referência" onPress={() => prefs.setTunerA4(a4 - 1)} />
        <RoundButton icon={Plus} label="Aumentar a referência" onPress={() => prefs.setTunerA4(a4 + 1)} />
      </Card>
      {a4 !== 440 ? (
        <Pressable onPress={() => prefs.setTunerA4(440)} accessibilityRole="button" style={{ marginTop: 8, marginLeft: 4 }}>
          <Text variant="caption" color="primary" weight="bold">
            Voltar para 440 Hz
          </Text>
        </Pressable>
      ) : null}
      <Text variant="caption" color="textMuted" style={{ marginTop: 16, marginHorizontal: 4 }}>
        Dica: toque uma corda de cada vez, deixe soar e afine subindo até a nota (afrouxe um pouco abaixo e aperte até chegar). Em lugar barulhento, chegue o celular perto do instrumento.
      </Text>
    </Screen>
  );
}

function RoundButton({ icon: Icon, label, onPress }: { icon: typeof Plus; label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => ({ width: 38, height: 38, borderRadius: 12, backgroundColor: t.colors.surfaceMuted, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
    >
      <Icon size={18} color={t.colors.text} strokeWidth={2.4} />
    </Pressable>
  );
}
