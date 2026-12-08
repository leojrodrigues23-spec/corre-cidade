import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

type Variant = 'primary' | 'dark' | 'soft' | 'muted' | 'outline' | 'danger' | 'light';

type Props = {
  label: string;
  onPress?: () => void;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  variant?: Variant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
  accessibilityLabel?: string;
};

export function Button({ label, onPress, icon: Icon, iconRight: IconRight, variant = 'primary', size = 'md', loading, disabled, style, fullWidth, accessibilityLabel }: Props) {
  const t = useTheme();
  const height = { sm: 38, md: 48, lg: 56 }[size];
  const palette: Record<Variant, { bg: string; fg: string }> = {
    primary: { bg: t.colors.primary, fg: '#FFFFFF' },
    dark: { bg: t.colors.dark, fg: t.colors.onDark },
    soft: { bg: t.colors.primarySoft, fg: t.colors.primary },
    muted: { bg: t.colors.surfaceMuted, fg: t.colors.text },
    outline: { bg: 'transparent', fg: t.colors.text },
    danger: { bg: t.colors.dangerSoft, fg: t.colors.danger },
    light: { bg: '#FFFFFF', fg: '#0F172A' },
  };
  const { bg, fg } = palette[variant];
  const inner = (
    <View style={{ height, paddingHorizontal: size === 'sm' ? 14 : 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      {loading ? <ActivityIndicator color={fg} /> : Icon ? <Icon size={size === 'sm' ? 16 : 19} color={fg} strokeWidth={2.2} /> : null}
      <Text variant="button" color={fg} style={size === 'sm' ? { fontSize: 14 } : null} numberOfLines={2} align="center">
        {label}
      </Text>
      {IconRight ? <IconRight size={16} color={fg} strokeWidth={2.4} /> : null}
    </View>
  );
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={({ pressed }) => [
        {
          borderRadius: size === 'sm' ? t.radii.sm : t.radii.md,
          overflow: 'hidden',
          backgroundColor: variant === 'primary' ? undefined : bg,
          borderWidth: variant === 'outline' ? 1 : 0,
          borderColor: t.colors.border,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          alignSelf: fullWidth ? 'stretch' : 'auto',
        },
        variant === 'primary' && !disabled && t.shadows.fab,
        style,
      ]}
    >
      {variant === 'primary' ? (
        <LinearGradient colors={['#8B5CF6', '#6D28D9']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: t.radii.md }}>
          {inner}
        </LinearGradient>
      ) : (
        inner
      )}
    </Pressable>
  );
}
