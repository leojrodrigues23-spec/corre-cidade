import { Text as RNText, type TextProps, type TextStyle } from 'react-native';

import { useTheme, type ColorTokens, type TypographyVariant } from '@/theme';

type Props = TextProps & {
  variant?: TypographyVariant;
  color?: keyof ColorTokens | (string & {});
  align?: TextStyle['textAlign'];
  weight?: 'regular' | 'medium' | 'semibold' | 'bold' | 'extrabold';
};

/** Texto com a tipografia e as cores do tema. */
export function Text({ variant = 'body', color = 'text', align, weight, style, ...rest }: Props) {
  const t = useTheme();
  const resolved = (t.colors as Record<string, string>)[color] ?? color;
  return (
    <RNText
      {...rest}
      style={[
        t.typography[variant],
        { color: resolved },
        align ? { textAlign: align } : null,
        weight ? { fontFamily: t.fonts[weight] } : null,
        style,
      ]}
    />
  );
}
