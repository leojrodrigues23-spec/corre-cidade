import { View } from 'react-native';

import { formatKey } from '@/lib/chords/notation';
import { usePreferences } from '@/store/preferences';
import { useTheme } from '@/theme';

import { Text } from './Text';

type Props = {
  value: string;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'soft' | 'dark';
};

const DIMS = { sm: { box: 34, note: 14, label: 7.5 }, md: { box: 40, note: 16, label: 8 }, lg: { box: 48, note: 20, label: 9 } };

/** Quadrado arredondado roxo-claro com "TOM" pequeno e a nota em negrito. */
export function KeyBadge({ value, label = 'TOM', size = 'md', variant = 'soft' }: Props) {
  const t = useTheme();
  const notation = usePreferences((s) => s.chordNotation);
  const d = DIMS[size];
  const dark = variant === 'dark';
  const shown = formatKey(value, notation);
  return (
    <View
      accessibilityLabel={`Tom ${shown}`}
      style={{
        minWidth: d.box,
        height: d.box,
        paddingHorizontal: 6,
        borderRadius: t.radii.sm,
        backgroundColor: dark ? t.colors.dark : t.colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        style={{ fontFamily: t.fonts.bold, fontSize: d.label, lineHeight: d.label + 2, letterSpacing: 0.6 }}
        color={t.colors.primaryMuted}
      >
        {label}
      </Text>
      <Text
        style={{ fontFamily: t.fonts.extrabold, fontSize: shown.length > 3 ? d.note - 4 : d.note, lineHeight: d.note + 3 }}
        color={dark ? t.colors.onDark : t.colors.primary}
        numberOfLines={1}
      >
        {shown}
      </Text>
    </View>
  );
}
