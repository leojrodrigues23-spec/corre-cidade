import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import * as DocumentPicker from 'expo-document-picker';
import { Crosshair, Minus, Pause, Play, Plus, RotateCcw, Sparkles, Trash2, Upload } from 'lucide-react-native';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';

import { api, useSongAudioActions, useSongAudioUrl } from '@/api';
import { Button, Card, SegmentedTabs, Switch, Text } from '@/components/ui';
import { Alert } from '@/lib/alert';
import { analyzeAudioUrl, canAnalyzeAudio } from '@/lib/analyzeAudio';
import { localBpm, markDownbeat as markBeatAsDownbeat, nearestBeat, type BeatMap } from '@/lib/beatTracker';
import { formatDuration } from '@/lib/format';
import { clampBpm, offsetFromTap, useMetronome } from '@/lib/metronome';
import { usePreferences } from '@/store/preferences';
import { useTheme } from '@/theme';
import type { Song } from '@/types/models';

type Mode = 'audio' | 'solo';
type Feel = 'normal' | 'dobrado';

/** Tocar junto: áudio de referência + metrônomo no BPM da música (com ou sem o áudio). */
export function SongPracticeCard({ song, canEdit }: { song: Song; canEdit: boolean }) {
  const t = useTheme();
  const prefs = usePreferences();
  const audioUrl = useSongAudioUrl(song.audioPath);
  const actions = useSongAudioActions(song);
  const hasAudio = !!song.audioPath;

  const player = useAudioPlayer(audioUrl.data ? { uri: audioUrl.data } : null, { updateInterval: 200 });
  const status = useAudioPlayerStatus(player);

  const [pickedMode, setPickedMode] = useState<Mode>('audio');
  const mode: Mode = hasAudio ? pickedMode : 'solo';
  const [clickOn, setClickOn] = useState(true);
  // Compasso dobrado: um clique a mais no meio de cada tempo (dobra a pulsação, o 1º tempo continua o mesmo)
  const [feel, setFeel] = useState<Feel>('normal');
  const [soloRunning, setSoloRunning] = useState(false);
  const [bpm, setBpm] = useState(song.bpm ?? 80);
  const [localOffset, setLocalOffset] = useState<number | null>(null);
  const offsetSec = (localOffset ?? song.audioOffsetMs ?? 0) / 1000;

  // Mapa de batidas: detectado no navegador a partir do áudio; o líder salva para a equipe
  const [localMap, setLocalMap] = useState<BeatMap | null>(null);
  const [analysisRun, setAnalysisRun] = useState(0);
  const savedMap = analysisRun ? null : (song.beatMap ?? null);
  const analysis = useQuery({
    queryKey: ['beat-analysis', song.audioPath, analysisRun],
    enabled: hasAudio && !!audioUrl.data && !savedMap && canAnalyzeAudio,
    staleTime: Infinity,
    retry: false,
    queryFn: async () => {
      const map = await analyzeAudioUrl(audioUrl.data!, song.bpm, prefs.metronomeBeats);
      if (map && canEdit) await api.saveBeatMap(song.id, map).catch(() => {});
      return map;
    },
  });
  const beatMap: BeatMap | null = localMap ?? savedMap ?? analysis.data ?? null;
  const following = mode === 'audio' && !!beatMap;

  // Ao trocar de modo, para tudo
  const setMode = (m: Mode) => {
    setSoloRunning(false);
    if (player.playing) player.pause();
    setPickedMode(m);
  };

  useEffect(() => {
    if (status.didJustFinish) player.seekTo(0).catch(() => {});
  }, [status.didJustFinish, player]);

  const clock = useCallback(() => (player.playing ? player.currentTime : null), [player]);
  const running = mode === 'audio' ? status.playing && clickOn : soloRunning;
  const beat = useMetronome({
    bpm,
    beatsPerBar: prefs.metronomeBeats,
    accent: prefs.metronomeAccent,
    volume: prefs.metronomeVolume,
    running,
    clock: mode === 'audio' ? clock : null,
    offsetSec: mode === 'audio' ? offsetSec : 0,
    beatMap: mode === 'audio' ? beatMap : null,
    subdivision: feel === 'dobrado' ? 2 : 1,
    subVolume: 1,
  });
  const liveBpm = following && beatMap ? (localBpm(beatMap.beats, status.currentTime) ?? Math.round(beatMap.bpm)) : null;

  const playing = mode === 'audio' ? status.playing : soloRunning;
  const toggle = async () => {
    if (mode === 'solo') return setSoloRunning((r) => !r);
    if (!audioUrl.data) return;
    if (status.playing) return player.pause();
    await setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    player.play();
  };

  // Barra de progresso (toque para pular)
  const [barWidth, setBarWidth] = useState(1);
  const duration = status.duration || song.durationSec || 0;
  const progress = duration ? Math.min(1, status.currentTime / duration) : 0;
  const seek = (x: number) => duration && player.seekTo(Math.max(0, Math.min(duration, (x / barWidth) * duration))).catch(() => {});

  const markDownbeat = () => {
    if (!status.playing) return Alert.alert('Dê o play primeiro', 'Com a música tocando, toque no botão bem no 1º tempo de um compasso.');
    if (beatMap) {
      // a batida mais perto do toque vira o 1º tempo
      const next = markBeatAsDownbeat(beatMap, nearestBeat(beatMap.beats, player.currentTime), prefs.metronomeBeats);
      setLocalMap(next);
      if (canEdit) actions.beatMap.mutate(next);
      return;
    }
    const off = offsetFromTap(player.currentTime, bpm, prefs.metronomeBeats);
    setLocalOffset(Math.round(off * 1000));
    if (canEdit) actions.offset.mutate(off * 1000);
  };

  const pickAudio = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true });
    if (res.canceled || !res.assets?.[0]) return;
    const a = res.assets[0];
    if (a.size && a.size > 40 * 1024 * 1024) return Alert.alert('Arquivo muito grande', 'Envie um áudio de até 40 MB.');
    if (player.playing) player.pause();
    actions.upload.mutate(a.uri, {
      onSuccess: () => {
        setLocalOffset(null);
        setLocalMap(null);
      },
    });
  };

  const removeAudio = () =>
    Alert.alert('Remover o áudio?', 'O metrônomo continua funcionando sozinho.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: () => {
          if (player.playing) player.pause();
          actions.remove.mutate();
        },
      },
    ]);

  const busy = actions.upload.isPending || actions.remove.isPending;
  const reanalyze = () => {
    if (player.playing) player.pause();
    setLocalMap(null);
    setAnalysisRun((n) => n + 1);
  };

  return (
    <Card padding={14} style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="bodySemibold" weight="bold">
          Tocar junto
        </Text>
        <Text variant="caption" color="textMuted">
          {hasAudio ? 'Áudio de referência + metrônomo' : 'Metrônomo'}
        </Text>
      </View>

      {hasAudio ? (
        <SegmentedTabs
          variant="light"
          value={mode}
          onChange={setMode}
          tabs={[
            { key: 'audio', label: 'Com o áudio' },
            { key: 'solo', label: 'Sem o áudio' },
          ]}
        />
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable
          onPress={toggle}
          accessibilityRole="button"
          accessibilityLabel={playing ? 'Pausar' : mode === 'audio' ? 'Tocar a música' : 'Ligar o metrônomo'}
          disabled={mode === 'audio' && !audioUrl.data}
          style={({ pressed }) => ({
            width: 54,
            height: 54,
            borderRadius: 27,
            backgroundColor: t.colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed || (mode === 'audio' && !audioUrl.data) ? 0.6 : 1,
          })}
        >
          {playing ? <Pause size={24} color="#FFFFFF" fill="#FFFFFF" /> : <Play size={24} color="#FFFFFF" fill="#FFFFFF" style={{ marginLeft: 3 }} />}
        </Pressable>

        <View style={{ flex: 1, gap: 8 }}>
          {mode === 'audio' ? (
            <>
              <Pressable
                onLayout={(e: LayoutChangeEvent) => setBarWidth(e.nativeEvent.layout.width || 1)}
                onPress={(e) => seek(e.nativeEvent.locationX)}
                accessibilityRole="adjustable"
                accessibilityLabel="Posição da música"
                hitSlop={10}
                style={{ height: 8, borderRadius: 4, backgroundColor: t.colors.surfaceMuted, overflow: 'hidden' }}
              >
                <View style={{ width: `${progress * 100}%`, height: '100%', backgroundColor: t.colors.primary }} />
              </Pressable>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text variant="caption" color="textMuted">
                  {audioUrl.isLoading ? 'Carregando…' : formatDuration(Math.floor(status.currentTime))}
                </Text>
                <Text variant="caption" color="textMuted">
                  {duration ? formatDuration(Math.round(duration)) : '—'}
                </Text>
              </View>
            </>
          ) : (
            <Text variant="caption" color="textSecondary">
              {soloRunning ? 'Metrônomo tocando' : 'Toque no play para ligar o metrônomo'}
            </Text>
          )}
        </View>
      </View>

      {/* Metrônomo */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 6, flex: 1 }}>
          {Array.from({ length: prefs.metronomeBeats }, (_, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                maxWidth: 34,
                height: 10,
                borderRadius: 5,
                backgroundColor: beat === i ? (i === 0 && prefs.metronomeAccent ? t.colors.cifraClub : t.colors.primary) : t.colors.surfaceMuted,
              }}
            />
          ))}
        </View>
        {following ? (
          <View style={{ alignItems: 'flex-end' }}>
            <Text variant="h3" weight="bold">
              {liveBpm ?? '—'} <Text variant="caption" color="textMuted">BPM</Text>
            </Text>
            <Text variant="caption" color="success" weight="bold">
              Seguindo a música
            </Text>
          </View>
        ) : (
          <>
            <StepButton icon={Minus} label="Diminuir BPM" onPress={() => setBpm((b) => clampBpm(b - 1))} />
            <View style={{ alignItems: 'center', minWidth: 52 }}>
              <Text variant="h3" weight="bold">
                {bpm}
              </Text>
              <Text variant="caption" color="textMuted">
                BPM
              </Text>
            </View>
            <StepButton icon={Plus} label="Aumentar BPM" onPress={() => setBpm((b) => clampBpm(b + 1))} />
          </>
        )}
      </View>

      <View style={{ gap: 6 }}>
        <SegmentedTabs
          variant="light"
          value={feel}
          onChange={setFeel}
          tabs={[
            { key: 'normal', label: 'Compasso normal' },
            { key: 'dobrado', label: 'Compasso dobrado' },
          ]}
        />
        {feel === 'dobrado' ? (
          <Text variant="caption" color="textMuted">
            Clique em dobro ({(following ? (liveBpm ?? bpm) : bpm) * 2} pulsos por minuto). O 1º tempo do compasso continua no mesmo lugar.
          </Text>
        ) : null}
      </View>

      {!following && song.bpm && bpm !== song.bpm ? (
        <Pressable onPress={() => setBpm(song.bpm!)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <RotateCcw size={13} color={t.colors.primary} />
          <Text variant="caption" color="primary" weight="bold">
            Voltar ao BPM da música ({song.bpm})
          </Text>
        </Pressable>
      ) : null}

      {mode === 'audio' ? (
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text variant="bodySemibold">Clique junto com o áudio</Text>
              <Text variant="caption" color="textMuted">
                {analysis.isFetching
                  ? 'Analisando o ritmo da gravação…'
                  : beatMap
                    ? `Batidas detectadas na gravação (${beatMap.beats.length})`
                    : canAnalyzeAudio
                      ? `BPM fixo · 1º tempo em ${offsetSec.toFixed(2).replace('.', ',')} s`
                      : 'BPM fixo · abra pelo site uma vez para o app detectar o ritmo'}
              </Text>
            </View>
            <Switch value={clickOn} onValueChange={setClickOn} accessibilityLabel="Metrônomo junto com o áudio" />
          </View>
          <Button label="Marcar o 1º tempo agora" icon={Crosshair} variant="soft" size="sm" fullWidth onPress={markDownbeat} />
          <Text variant="caption" color="textMuted">
            {beatMap
              ? 'O clique acompanha cada batida da gravação, mesmo quando ela acelera ou desacelera. Se o clique forte não cair no começo do compasso, toque no botão bem no 1º tempo enquanto a música toca.'
              : 'Se o clique estiver fora do tempo, toque no botão no começo de um compasso enquanto a música toca.'}
            {canEdit ? ' O ajuste fica salvo para a equipe.' : ''}
          </Text>
          {canEdit && canAnalyzeAudio ? (
            <Button label={analysis.isFetching ? 'Analisando…' : 'Detectar o ritmo de novo'} icon={Sparkles} variant="muted" size="sm" fullWidth disabled={analysis.isFetching} onPress={reanalyze} />
          ) : null}
        </View>
      ) : null}

      {canEdit ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button label={hasAudio ? 'Trocar áudio' : 'Enviar áudio'} icon={Upload} variant="muted" size="sm" style={{ flex: 1 }} loading={actions.upload.isPending} disabled={busy} onPress={pickAudio} />
          {hasAudio ? <Button label="Remover" icon={Trash2} variant="muted" size="sm" style={{ flex: 1 }} disabled={busy} onPress={removeAudio} /> : null}
        </View>
      ) : null}
    </Card>
  );
}

function StepButton({ icon: Icon, label, onPress }: { icon: typeof Plus; label: string; onPress: () => void }) {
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
        timer.current = setInterval(onPress, 80);
      }}
      onPressOut={stop}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => ({ width: 38, height: 38, borderRadius: 12, backgroundColor: t.colors.surfaceMuted, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
    >
      <Icon size={18} color={t.colors.text} strokeWidth={2.4} />
    </Pressable>
  );
}
