import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

import { Glow } from './Glow';

type Props = { children: ReactNode; style?: StyleProp<ViewStyle>; safeTop?: boolean };

/** Header de destaque: gradiente #0F172A → #2A1B5E com brilho roxo radial. */
export function GradientHeader({ children, style, safeTop = true }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ overflow: 'hidden' }}>
      <LinearGradient
        colors={[t.colors.heroFrom, t.colors.heroTo]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={[{ paddingTop: safeTop ? insets.top + 8 : 16, paddingHorizontal: t.spacing.screen, paddingBottom: 18 }, style]}
      >
        <Glow color={t.colors.heroGlow} opacity={0.55} size={380} style={{ top: -170, right: -150 }} />
        <Glow color="#A78BFA" opacity={0.18} size={260} style={{ bottom: -150, left: -90 }} />
        {children}
      </LinearGradient>
    </View>
  );
}

/** Card escuro com o mesmo gradiente (próximo ensaio, card do perfil). */
export function HeroCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={[{ borderRadius: t.radii.xl, overflow: 'hidden', ...t.shadows.raised }, style]}>
      <LinearGradient colors={[t.colors.heroFrom, t.colors.heroTo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 18 }}>
        <Glow color={t.colors.heroGlow} opacity={0.6} size={300} style={{ top: -130, right: -110 }} />
        {children}
      </LinearGradient>
    </View>
  );
}
