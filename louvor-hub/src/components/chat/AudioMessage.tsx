import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Pause, Play } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui';
import { formatDuration } from '@/lib/format';
import { useTheme } from '@/theme';

import { Waveform } from './Waveform';

type Props = { url: string | null; durationSec: number; waveform: number[]; mine: boolean };

/** Player de áudio da bolha: botão play/pause, waveform e duração. */
export function AudioMessage({ url, durationSec, waveform, mine }: Props) {
  const t = useTheme();
  const player = useAudioPlayer(url ? { uri: url } : null);
  const status = useAudioPlayerStatus(player);

  // Áudios de exemplo (sem arquivo) simulam a reprodução para demonstrar a UI.
  const [fakePlaying, setFakePlaying] = useState(false);
  const [fakeTime, setFakeTime] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);

  const playing = url ? status.playing : fakePlaying;
  const duration = url && status.duration > 0 ? status.duration : durationSec;
  const current = url ? status.currentTime : fakeTime;
  const progress = duration ? current / duration : 0;

  useEffect(() => {
    if (url && status.didJustFinish) player.seekTo(0).catch(() => {});
  }, [url, status.didJustFinish, player]);

  const toggle = () => {
    if (url) {
      if (status.playing) player.pause();
      else player.play();
      return;
    }
    if (fakePlaying) {
      if (timer.current) clearInterval(timer.current);
      setFakePlaying(false);
      return;
    }
    setFakePlaying(true);
    timer.current = setInterval(() => {
      setFakeTime((s) => {
        if (s + 0.25 >= durationSec) {
          if (timer.current) clearInterval(timer.current);
          setFakePlaying(false);
          return 0;
        }
        return s + 0.25;
      });
    }, 250);
  };

  const btnBg = mine ? '#FFFFFF' : t.colors.primary;
  const btnFg = mine ? t.colors.primary : '#FFFFFF';
  const Icon = playing ? Pause : Play;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 2 }}>
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityLabel={`${playing ? 'Pausar' : 'Ouvir'} áudio de ${formatDuration(duration)}`}
        style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: btnBg, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon size={16} color={btnFg} fill={btnFg} strokeWidth={0} style={playing ? null : { marginLeft: 2 }} />
      </Pressable>
      <Waveform
        data={waveform}
        progress={progress}
        playedColor={mine ? '#FFFFFF' : t.colors.primary}
        restColor={mine ? 'rgba(255,255,255,0.5)' : t.colors.primaryMuted}
      />
      <Text variant="caption" weight="semibold" color={mine ? '#FFFFFF' : t.colors.textSecondary} style={{ minWidth: 30 }}>
        {formatDuration(playing || current > 0 ? current : duration)}
      </Text>
    </View>
  );
}
