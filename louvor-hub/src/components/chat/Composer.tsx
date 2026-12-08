import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Image as ImageIcon, Mic, Plus, Send } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ListGroup, ListRow, Sheet, Text } from '@/components/ui';
import { useKeyboardInset } from '@/hooks/useKeyboardInset';
import { formatDuration } from '@/lib/format';
import { useTheme, webInputReset } from '@/theme';

import { dbToLevel, resampleWaveform } from './Waveform';
import { Alert } from '@/lib/alert';

export type ComposerSend =
  | { type: 'text'; content: string }
  | { type: 'image'; localUri: string; content?: string | null }
  | { type: 'audio'; localUri: string; durationSec: number; waveform: number[] };

type Props = { onSend: (m: ComposerSend) => void; onTyping: (typing: boolean) => void; disabled?: boolean };

const MIN_AUDIO_SEC = 1;

/** No navegador, grava em MP4/AAC quando possível: toca no iPhone e no Android. */
const WEB_AUDIO_MIME =
  Platform.OS === 'web' && typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.('audio/mp4') ? 'audio/mp4' : 'audio/webm';

export function Composer({ onSend, onTyping, disabled }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const keyboardInset = useKeyboardInset();
  const [text, setText] = useState('');
  const [attachOpen, setAttachOpen] = useState(false);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ---- gravação de áudio (segurar o microfone)
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true, web: { mimeType: WEB_AUDIO_MIME, bitsPerSecond: 96_000 } });
  const recState = useAudioRecorderState(recorder, 100);
  const levels = useRef<number[]>([]);
  const [recording, setRecording] = useState(false);
  const pulse = useState(() => new Animated.Value(1))[0];

  useEffect(() => {
    if (recording && recState.isRecording) levels.current.push(dbToLevel(recState.metering));
  }, [recording, recState.durationMillis, recState.isRecording, recState.metering]);

  useEffect(() => {
    if (!recording) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.3, duration: 500, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [recording, pulse]);

  const startRecording = async () => {
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Microfone bloqueado', 'Permita o acesso ao microfone nas configurações do aparelho para enviar áudios.');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      levels.current = [];
      recorder.record();
      setRecording(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    } catch {
      Alert.alert('Não foi possível gravar', 'Tente novamente em instantes.');
    }
  };

  const stopRecording = async () => {
    if (!recording) return;
    setRecording(false);
    const durationSec = recorder.getStatus().durationMillis / 1000;
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    } catch {
      /* ignora */
    }
    if (durationSec < MIN_AUDIO_SEC || !recorder.uri) {
      Alert.alert('Áudio muito curto', 'Segure o microfone enquanto fala e solte para enviar.');
      return;
    }
    onSend({ type: 'audio', localUri: recorder.uri, durationSec: Math.round(durationSec), waveform: resampleWaveform(levels.current) });
  };

  // ---- fotos
  const pickImage = async (source: 'camera' | 'library') => {
    setAttachOpen(false);
    const perm = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(source === 'camera' ? 'Câmera bloqueada' : 'Fotos bloqueadas', 'Permita o acesso nas configurações do aparelho.');
      return;
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7, allowsEditing: true };
    const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!res.canceled && res.assets[0]) onSend({ type: 'image', localUri: res.assets[0].uri, content: text.trim() || null });
  };

  const changeText = (v: string) => {
    setText(v);
    onTyping(v.length > 0);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => onTyping(false), 3000);
  };

  const send = () => {
    const content = text.trim();
    if (!content) return;
    onSend({ type: 'text', content });
    setText('');
    onTyping(false);
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 10,
        paddingHorizontal: 14,
        paddingTop: 10,
        paddingBottom: (keyboardInset > 0 ? 0 : insets.bottom) + 10,
        backgroundColor: t.colors.surface,
        borderTopWidth: 1,
        borderTopColor: t.colors.divider,
      }}
    >
      {recording ? (
        <View style={{ flex: 1, height: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: 24, backgroundColor: t.colors.dangerSoft }}>
          <Animated.View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: t.colors.danger, opacity: pulse }} />
          <Text variant="bodySemibold" color="danger">
            {formatDuration(recState.durationMillis / 1000)}
          </Text>
          <Text variant="caption" color="textSecondary" style={{ flex: 1 }} numberOfLines={1}>
            Gravando… solte para enviar
          </Text>
        </View>
      ) : (
        <>
          <Pressable
            onPress={() => setAttachOpen(true)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel="Anexar foto"
            style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: t.colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' }}
          >
            <Plus size={22} color={t.colors.text} strokeWidth={2} />
          </Pressable>
          <View style={{ flex: 1, minHeight: 46, maxHeight: 120, flexDirection: 'row', alignItems: 'center', borderRadius: 23, backgroundColor: t.colors.surfaceMuted, paddingLeft: 16, paddingRight: 8 }}>
            <TextInput
              value={text}
              onChangeText={changeText}
              placeholder="Mensagem..."
              placeholderTextColor={t.colors.textMuted}
              multiline
              editable={!disabled}
              accessibilityLabel="Mensagem"
              style={[{ flex: 1, fontFamily: t.fonts.regular, fontSize: 15, color: t.colors.text, paddingVertical: Platform.OS === 'ios' ? 12 : 8, maxHeight: 110 }, webInputReset]}
            />
            <Pressable onPress={() => pickImage('camera')} hitSlop={6} accessibilityRole="button" accessibilityLabel="Tirar foto" style={{ width: 36, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Camera size={20} color={t.colors.textSecondary} strokeWidth={1.8} />
            </Pressable>
          </View>
        </>
      )}

      {text.trim() && !recording ? (
        <Pressable
          onPress={send}
          accessibilityRole="button"
          accessibilityLabel="Enviar"
          style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 24, backgroundColor: t.colors.primary, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1, ...t.shadows.fab })}
        >
          <Send size={20} color="#FFFFFF" strokeWidth={2} style={{ marginLeft: -2 }} />
        </Pressable>
      ) : (
        <Pressable
          onPressIn={startRecording}
          onPressOut={stopRecording}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel="Segure para gravar um áudio"
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: recording ? t.colors.danger : t.colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            transform: [{ scale: recording ? 1.15 : 1 }],
            ...t.shadows.fab,
          }}
        >
          <Mic size={21} color="#FFFFFF" strokeWidth={2} />
        </Pressable>
      )}

      <Sheet visible={attachOpen} onClose={() => setAttachOpen(false)} title="Enviar foto">
        <ListGroup>
          <ListRow icon={Camera} title="Câmera" subtitle="Tirar uma foto agora" onPress={() => pickImage('camera')} />
          <ListRow icon={ImageIcon} accent="blue" title="Galeria" subtitle="Escolher do celular" onPress={() => pickImage('library')} />
        </ListGroup>
      </Sheet>
    </View>
  );
}
