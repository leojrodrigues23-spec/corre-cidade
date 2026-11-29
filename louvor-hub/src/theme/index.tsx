import { useMemo } from 'react';
import { StyleSheet } from 'react-native';

import { usePreferences } from '@/store/preferences';

import { buildTheme, darkTheme, lightTheme, type Theme } from './theme';

export * from './theme';

/** Tema atual (claro/escuro) conforme a preferência do usuário. */
export function useTheme(): Theme {
  const scheme = usePreferences((s) => s.theme);
  return scheme === 'dark' ? darkTheme : lightTheme;
}

/**
 * Cria um hook de estilos dependente do tema:
 *   const useStyles = createStyles((t) => ({ box: { backgroundColor: t.colors.surface } }));
 */
export function createStyles<T extends StyleSheet.NamedStyles<T>>(factory: (theme: Theme) => T) {
  const cache = new Map<string, T>();
  return function useStyles(): T {
    const theme = useTheme();
    return useMemo(() => {
      const hit = cache.get(theme.scheme);
      if (hit) return hit;
      const styles = StyleSheet.create(factory(theme)) as T;
      cache.set(theme.scheme, styles);
      return styles;
    }, [theme]);
  };
}

export { buildTheme };
