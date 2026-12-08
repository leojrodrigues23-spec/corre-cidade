import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

type Props = {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  actionIcon?: ReactNode;
  onAction?: () => void;
  /** "overline" = rótulo pequeno em caixa alta (CONTA, PREFERÊNCIAS, A–Z). */
  variant?: 'title' | 'overline';
  style?: StyleProp<ViewStyle>;
};

export function SectionHeader({ title, subtitle, actionLabel, actionIcon, onAction, variant = 'title', style }: Props) {
  const t = useTheme();
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 28 }, style]}>
      <View style={{ flex: 1 }}>
        {variant === 'overline' ? (
          <Text variant="overline" color="textMuted" accessibilityRole="header">
            {title.toUpperCase()}
          </Text>
        ) : (
          <Text variant="h3" accessibilityRole="header">
            {title}
          </Text>
        )}
        {subtitle ? (
          <Text variant="subtitle" color="textSecondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          hitSlop={12}
          accessibilityRole="button"
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: t.sizes.touch, opacity: pressed ? 0.6 : 1 })}
        >
          {actionIcon}
          <Text variant={variant === 'overline' ? 'caption' : 'bodySemibold'} color="primary" weight="semibold">
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
