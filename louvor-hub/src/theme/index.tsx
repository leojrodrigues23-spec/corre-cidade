import { usePreferences } from '@/store/preferences';

import { buildTheme, darkTheme, lightTheme, type Theme } from './theme';

export * from './theme';

/** Tema atual (claro/escuro) conforme a preferência do usuário. */
export function useTheme(): Theme {
  const scheme = usePreferences((s) => s.theme);
  return scheme === 'dark' ? darkTheme : lightTheme;
}

export { buildTheme };
