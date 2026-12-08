import type { ReactNode } from 'react';
import { ScrollView, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useTheme } from '@/theme';

import { KeyboardAware } from './KeyboardAware';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  /** Espaço inferior extra (ex.: FAB / barra de ações). */
  bottomInset?: number;
  contentStyle?: StyleProp<ViewStyle>;
  safeTop?: boolean;
  background?: string;
  refreshControl?: ScrollViewProps['refreshControl'];
};

/** Container de tela com fundo do tema e safe area superior. */
export function Screen({ children, scroll = true, bottomInset = 24, contentStyle, safeTop = true, background, refreshControl }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const desktop = useIsDesktop();
  const pad = { paddingTop: safeTop ? insets.top + (desktop ? 28 : 8) : 0, paddingHorizontal: desktop ? 36 : t.spacing.screen };
  const bg = { flex: 1, backgroundColor: background ?? t.colors.background };
  if (!scroll) return <View style={[bg, pad, contentStyle]}>{children}</View>;
  return (
    <KeyboardAware style={{ backgroundColor: background ?? t.colors.background }}>
    <ScrollView
      style={bg}
      contentContainerStyle={[pad, { paddingBottom: bottomInset }, contentStyle]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
    </KeyboardAware>
  );
}
