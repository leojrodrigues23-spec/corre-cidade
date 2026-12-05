import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padding?: number;
  radius?: number;
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
  /** Sem sombra (ex.: dentro de outro card). */
  flat?: boolean;
};

/** Card branco com raio 18 e sombra suave. */
export function Card({ children, style, padding, radius, onPress, onLongPress, accessibilityLabel, flat }: Props) {
  const t = useTheme();
  const base: ViewStyle = {
    backgroundColor: t.colors.surface,
    borderRadius: radius ?? t.radii.lg,
    padding: padding ?? t.spacing.lg,
    ...(flat ? null : t.shadows.card),
    ...(t.scheme === 'dark' ? { borderWidth: 1, borderColor: t.colors.border } : null),
  };
  if (!onPress && !onLongPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [base, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }, style]}
    >
      {children}
    </Pressable>
  );
}
