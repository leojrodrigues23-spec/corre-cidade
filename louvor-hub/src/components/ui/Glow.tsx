import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { View, type StyleProp, type ViewStyle } from 'react-native';

type Props = { color?: string; opacity?: number; style?: StyleProp<ViewStyle>; size?: number };

/** Brilho radial roxo usado nos headers e cards escuros. */
export function Glow({ color = '#7C3AED', opacity = 0.55, style, size = 320 }: Props) {
  const id = `glow-${color.replace('#', '')}-${Math.round(opacity * 100)}`;
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={opacity} />
            <Stop offset="0.55" stopColor={color} stopOpacity={opacity * 0.35} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width={size} height={size} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
