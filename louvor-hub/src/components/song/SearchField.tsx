import { Mic, Search, X } from 'lucide-react-native';
import { Pressable, TextInput, View } from 'react-native';

import { useTheme, webInputReset } from '@/theme';

type Props = { value: string; onChangeText: (v: string) => void; placeholder: string; autoFocus?: boolean };

export function SearchField({ value, onChangeText, placeholder, autoFocus }: Props) {
  const t = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        height: 50,
        paddingHorizontal: 14,
        borderRadius: t.radii.lg,
        backgroundColor: t.colors.surface,
        ...t.shadows.soft,
        ...(t.scheme === 'dark' ? { borderWidth: 1, borderColor: t.colors.border } : null),
      }}
    >
      <Search size={19} color={t.colors.textMuted} strokeWidth={1.9} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={t.colors.textMuted}
        autoFocus={autoFocus}
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel={placeholder}
        style={[{ flex: 1, height: '100%', fontFamily: t.fonts.regular, fontSize: 15, color: t.colors.text }, webInputReset]}
      />
      {value ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Limpar busca">
          <X size={18} color={t.colors.textMuted} strokeWidth={2} />
        </Pressable>
      ) : (
        <Mic size={18} color={t.colors.textMuted} strokeWidth={1.8} aria-hidden />
      )}
    </View>
  );
}
