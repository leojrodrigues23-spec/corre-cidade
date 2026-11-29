import { TextInput, View, type TextInputProps } from 'react-native';

import { useTheme, webInputReset } from '@/theme';

import { Text } from './Text';

type Props = TextInputProps & { label?: string; hint?: string; error?: string | null; mono?: boolean };

export function TextField({ label, hint, error, mono, style, multiline, ...rest }: Props) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      {label ? (
        <Text variant="caption" weight="semibold" color="textSecondary">
          {label}
        </Text>
      ) : null}
      <TextInput
        placeholderTextColor={t.colors.textMuted}
        multiline={multiline}
        accessibilityLabel={label}
        {...rest}
        style={[
          {
            minHeight: 48,
            borderRadius: t.radii.md,
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: error ? t.colors.danger : t.colors.border,
            paddingHorizontal: 14,
            paddingVertical: multiline ? 12 : 0,
            color: t.colors.text,
            fontFamily: mono ? undefined : t.fonts.regular,
            fontSize: mono ? 14 : 15,
            textAlignVertical: multiline ? 'top' : 'center',
          },
          mono && { fontFamily: 'monospace' },
          webInputReset,
          style,
        ]}
      />
      {error ? (
        <Text variant="caption" color="danger">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" color="textMuted">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}
