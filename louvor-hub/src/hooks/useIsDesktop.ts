import { Platform, useWindowDimensions } from 'react-native';

import { DESKTOP_BREAKPOINT } from '@/lib/layout';

/** Navegador de computador com tela larga: usa menu lateral e conteúdo em colunas. */
export function useIsDesktop() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= DESKTOP_BREAKPOINT;
}
