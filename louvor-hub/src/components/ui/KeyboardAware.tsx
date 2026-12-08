import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, View, type StyleProp, type ViewStyle } from 'react-native';

import { useKeyboardInset } from '@/hooks/useKeyboardInset';

type Props = { children: ReactNode; style?: StyleProp<ViewStyle> };

/**
 * Mantém campos e botões acima do teclado.
 * iOS e Android (edge-to-edge, sem redimensionar a janela): padding pelo KeyboardAvoidingView.
 * Navegador/PWA: padding medido pelo visualViewport (Safari do iPhone e Chrome do Android).
 */
export function KeyboardAware({ children, style }: Props) {
  if (Platform.OS === 'web') return <WebKeyboardAware style={style}>{children}</WebKeyboardAware>;
  return (
    <KeyboardAvoidingView behavior="padding" style={[{ flex: 1 }, style]}>
      {children}
    </KeyboardAvoidingView>
  );
}

function WebKeyboardAware({ children, style }: Props) {
  const inset = useKeyboardInset();
  return <View style={[{ flex: 1 }, style, { paddingBottom: inset }]}>{children}</View>;
}
