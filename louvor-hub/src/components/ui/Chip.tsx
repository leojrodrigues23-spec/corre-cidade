import { Pressable } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

type Props = { label: string; selected?: boolean; onPress?: () => void };

/** Chip de filtro: selecionado = azul-escuro; normal = branco. */
export function Chip({ label, selected, onPress }: Props) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => ({
        height: 36,
        minWidth: 44,
        paddingHorizontal: 16,
        borderRadius: t.radii.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: selected ? t.colors.dark : t.colors.surface,
        opacity: pressed ? 0.8 : 1,
        ...(selected ? null : t.shadows.soft),
        ...(t.scheme === 'dark' && !selected ? { borderWidth: 1, borderColor: t.colors.border } : null),
      })}
    >
      <Text variant="bodySemibold" style={{ fontSize: 14 }} color={selected ? t.colors.onDark : t.colors.textSecondary}>
        {label}
      </Text>
    </Pressable>
  );
}
