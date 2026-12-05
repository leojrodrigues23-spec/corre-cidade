import { View } from 'react-native';

import { Text } from '@/components/ui';
import { useTheme } from '@/theme';

/** Chip informativo da cifra: "CAPO / 2ª casa". `dark` = chip do tom. */
export function SongInfoChip({ label, value, dark, flex }: { label: string; value: string; dark?: boolean; flex?: number }) {
  const t = useTheme();
  return (
    <View
      style={{
        flex,
        minWidth: 54,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: t.radii.md,
        backgroundColor: dark ? t.colors.dark : t.colors.surface,
        ...(dark ? null : t.shadows.soft),
        ...(t.scheme === 'dark' && !dark ? { borderWidth: 1, borderColor: t.colors.border } : null),
      }}
    >
      <Text variant="overline" style={{ fontSize: 9.5 }} color={dark ? t.colors.primaryMuted : t.colors.textMuted}>
        {label}
      </Text>
      <Text style={{ fontFamily: t.fonts.extrabold, fontSize: 17, lineHeight: 22 }} color={dark ? t.colors.onDark : t.colors.text} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}
