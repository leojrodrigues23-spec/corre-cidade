import { LinearGradient } from 'expo-linear-gradient';
import { AudioLines } from 'lucide-react-native';
import { View } from 'react-native';

import { Text } from '@/components/ui';
import { useTheme } from '@/theme';

/** Logo "Louvor Hub": ícone com ondas de áudio + wordmark. */
export function Logo({ size = 40, showWordmark = true, wordmarkColor }: { size?: number; showWordmark?: boolean; wordmarkColor?: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityRole="header" accessibilityLabel="Louvor Hub">
      <LinearGradient
        colors={['#8B5CF6', '#6D28D9']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ width: size, height: size, borderRadius: size * 0.3, alignItems: 'center', justifyContent: 'center', ...t.shadows.fab }}
      >
        <AudioLines size={size * 0.5} color="#FFFFFF" strokeWidth={2.2} />
      </LinearGradient>
      {showWordmark ? (
        <Text style={{ fontFamily: t.fonts.extrabold, fontSize: 20, letterSpacing: -0.5 }} color={wordmarkColor ?? 'text'}>
          Louvor <Text style={{ fontFamily: t.fonts.extrabold, fontSize: 20, letterSpacing: -0.5 }} color="primary">Hub</Text>
        </Text>
      ) : null}
    </View>
  );
}
