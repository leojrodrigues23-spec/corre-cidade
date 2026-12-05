import { View } from 'react-native';

import { Text } from '@/components/ui';
import { formatDay, formatMonthShort } from '@/lib/format';
import { useTheme } from '@/theme';

/** Bloco de data "04 / DEZ" em roxo claro. */
export function DateBlock({ date, size = 56 }: { date: string; size?: number }) {
  const t = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size + 4,
        borderRadius: t.radii.md,
        backgroundColor: t.colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontFamily: t.fonts.extrabold, fontSize: 22, lineHeight: 26 }} color="primary">
        {formatDay(date)}
      </Text>
      <Text style={{ fontFamily: t.fonts.bold, fontSize: 10, letterSpacing: 0.8 }} color="primaryMuted">
        {formatMonthShort(date)}
      </Text>
    </View>
  );
}
