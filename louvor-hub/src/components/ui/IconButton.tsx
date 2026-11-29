import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

type Props = {
  icon: LucideIcon;
  onPress?: () => void;
  accessibilityLabel: string;
  /** surface = branco com sombra; glass = translúcido sobre header escuro; muted = cinza claro; plain = sem fundo */
  variant?: 'surface' | 'glass' | 'muted' | 'plain';
  size?: number;
  iconColor?: string;
  badge?: ReactNode;
  style?: StyleProp<ViewStyle>;
  filled?: boolean;
};

export function IconButton({ icon: Icon, onPress, accessibilityLabel, variant = 'surface', size = 44, iconColor, badge, style, filled }: Props) {
  const t = useTheme();
  const bg = {
    surface: t.colors.surface,
    glass: 'rgba(255,255,255,0.10)',
    muted: t.colors.surfaceMuted,
    plain: 'transparent',
  }[variant];
  const color = iconColor ?? (variant === 'glass' ? '#FFFFFF' : t.colors.text);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={size < 44 ? (44 - size) / 2 : 0}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.32),
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.7 : 1,
        },
        variant === 'surface' && t.shadows.soft,
        variant === 'glass' && { borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
        variant === 'surface' && t.scheme === 'dark' && { borderWidth: 1, borderColor: t.colors.border },
        style,
      ]}
    >
      <Icon size={20} color={color} strokeWidth={1.9} fill={filled ? color : 'none'} />
      {badge ? <View style={{ position: 'absolute', top: 8, right: 9 }}>{badge}</View> : null}
    </Pressable>
  );
}
