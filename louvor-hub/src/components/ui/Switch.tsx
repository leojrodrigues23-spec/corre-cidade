import { useEffect, useState } from 'react';
import { Animated, Pressable } from 'react-native';

import { useTheme } from '@/theme';

type Props = { value: boolean; onValueChange: (v: boolean) => void; accessibilityLabel: string; disabled?: boolean };

/** Switch roxo no estilo do protótipo (48×28). */
export function Switch({ value, onValueChange, accessibilityLabel, disabled }: Props) {
  const t = useTheme();
  const anim = useState(() => new Animated.Value(value ? 1 : 0))[0];
  useEffect(() => {
    Animated.timing(anim, { toValue: value ? 1 : 0, duration: 160, useNativeDriver: false }).start();
  }, [value, anim]);
  const bg = anim.interpolate({ inputRange: [0, 1], outputRange: [t.colors.border, t.colors.primary] });
  const x = anim.interpolate({ inputRange: [0, 1], outputRange: [3, 23] });
  return (
    <Pressable
      onPress={() => !disabled && onValueChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      style={{ opacity: disabled ? 0.5 : 1 }}
    >
      <Animated.View style={{ width: 48, height: 28, borderRadius: 14, backgroundColor: bg, justifyContent: 'center' }}>
        <Animated.View
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: '#FFFFFF',
            transform: [{ translateX: x }],
            ...t.shadows.soft,
          }}
        />
      </Animated.View>
    </Pressable>
  );
}
