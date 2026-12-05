import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';

import { useTheme } from '@/theme';

/** Barra com dois segmentos: confirmados (roxo) + pendentes (âmbar). */
export function ProgressBar({ total, confirmed, pending = 0 }: { total: number; confirmed: number; pending?: number }) {
  const t = useTheme();
  const pc = total ? (confirmed / total) * 100 : 0;
  const pp = total ? (pending / total) * 100 : 0;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: total, now: confirmed }}
      style={{ height: 6, borderRadius: 3, backgroundColor: t.colors.surfaceMuted, flexDirection: 'row', overflow: 'hidden' }}
    >
      <LinearGradient colors={['#7C3AED', '#A78BFA']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: `${pc}%`, height: '100%' }} />
      <View style={{ width: `${pp}%`, height: '100%', backgroundColor: t.colors.warningBar }} />
    </View>
  );
}
