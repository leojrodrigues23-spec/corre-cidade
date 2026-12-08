import type { LucideIcon } from 'lucide-react-native';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

export type SegmentedTab<K extends string> = { key: K; label: string; icon?: LucideIcon };

type Props<K extends string> = {
  tabs: SegmentedTab<K>[];
  value: K;
  onChange: (key: K) => void;
  /** glass = sobre o header escuro (protótipo); light = sobre fundo claro */
  variant?: 'glass' | 'light';
  style?: StyleProp<ViewStyle>;
};

export function SegmentedTabs<K extends string>({ tabs, value, onChange, variant = 'glass', style }: Props<K>) {
  const t = useTheme();
  const glass = variant === 'glass';
  return (
    <View
      accessibilityRole="tablist"
      style={[
        {
          flexDirection: 'row',
          padding: 4,
          borderRadius: t.radii.md,
          backgroundColor: glass ? 'rgba(255,255,255,0.08)' : t.colors.surfaceMuted,
          borderWidth: glass ? 1 : 0,
          borderColor: 'rgba(255,255,255,0.12)',
        },
        style,
      ]}
    >
      {tabs.map((tab) => {
        const active = tab.key === value;
        const fg = active ? (glass ? '#0F172A' : t.colors.text) : glass ? 'rgba(255,255,255,0.72)' : t.colors.textSecondary;
        const Icon = tab.icon;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onChange(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={{
              flex: 1,
              height: 38,
              borderRadius: t.radii.sm,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              backgroundColor: active ? (glass ? '#FFFFFF' : t.colors.surface) : 'transparent',
              ...(active && !glass ? t.shadows.soft : null),
            }}
          >
            {Icon ? <Icon size={16} color={fg} strokeWidth={2} /> : null}
            <Text variant="bodySemibold" color={fg} style={{ fontSize: 14 }} weight={active ? 'bold' : 'semibold'}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
