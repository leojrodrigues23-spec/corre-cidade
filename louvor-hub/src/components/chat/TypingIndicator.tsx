import { useEffect, useState } from 'react';
import { Animated, View } from 'react-native';

import { Text } from '@/components/ui';
import { useTheme } from '@/theme';

/** "Ana Beatriz está digitando…" com três pontinhos animados. */
export function TypingIndicator({ names }: { names: string[] }) {
  const t = useTheme();
  const [dots] = useState(() => [0, 1, 2].map(() => new Animated.Value(0.3)));
  useEffect(() => {
    const anims = dots.map((d, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 150),
          Animated.timing(d, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(d, { toValue: 0.3, duration: 300, useNativeDriver: true }),
          Animated.delay((2 - i) * 150),
        ]),
      ),
    );
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
  }, [dots]);
  if (!names.length) return null;
  const label = names.length === 1 ? `${names[0]} está digitando…` : `${names.slice(0, 2).join(' e ')} estão digitando…`;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 40, marginTop: 8 }} accessibilityLiveRegion="polite" accessibilityLabel={label}>
      <View style={{ flexDirection: 'row', gap: 4, backgroundColor: t.colors.bubbleOther, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, ...t.shadows.soft }}>
        {dots.map((d, i) => (
          <Animated.View key={i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.colors.primaryMuted, opacity: d }} />
        ))}
      </View>
      <Text variant="caption" color="textSecondary" style={{ fontStyle: 'italic' }}>
        {label}
      </Text>
    </View>
  );
}
