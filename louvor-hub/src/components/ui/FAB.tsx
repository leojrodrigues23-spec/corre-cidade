import { LinearGradient } from 'expo-linear-gradient';
import { Plus, type LucideIcon } from 'lucide-react-native';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

import { Text } from './Text';

type Props = {
  onPress: () => void;
  label?: string;
  icon?: LucideIcon;
  accessibilityLabel?: string;
  /** Distância extra do rodapé (ex.: acima da tab bar). */
  bottom?: number;
  style?: StyleProp<ViewStyle>;
  /** Usa a safe area inferior (telas sem tab bar). */
  respectSafeArea?: boolean;
};

/** Botão flutuante roxo: circular ("+") ou estendido com rótulo. */
export function FAB({ onPress, label, icon: Icon = Plus, accessibilityLabel, bottom = 16, style, respectSafeArea }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const extended = !!label;
  const size = extended ? 52 : 58;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        {
          position: 'absolute',
          right: t.spacing.screen,
          bottom: bottom + (respectSafeArea ? insets.bottom : 0),
          borderRadius: extended ? t.radii.lg : t.radii.xl,
          ...t.shadows.fab,
          transform: [{ scale: pressed ? 0.96 : 1 }],
        },
        style,
      ]}
    >
      <LinearGradient
        colors={['#8B5CF6', '#6D28D9']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          height: size,
          minWidth: size,
          paddingHorizontal: extended ? 20 : 0,
          borderRadius: extended ? t.radii.lg : t.radii.xl,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        <Icon size={extended ? 20 : 26} color="#FFFFFF" strokeWidth={2.4} />
        {extended ? (
          <Text variant="button" color="#FFFFFF">
            {label}
          </Text>
        ) : null}
      </LinearGradient>
    </Pressable>
  );
}
