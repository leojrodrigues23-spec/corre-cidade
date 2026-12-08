import * as Updates from 'expo-updates';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * App (Expo Go / instalado): procura uma versão nova ao abrir e ao voltar para
 * o app; baixa em segundo plano e avisa quando estiver pronta para aplicar.
 */
export function useAppUpdate() {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (!Updates.isEnabled || __DEV__) return;
    let busy = false;
    const check = async () => {
      if (busy) return;
      busy = true;
      try {
        const res = await Updates.checkForUpdateAsync();
        if (res.isAvailable) {
          await Updates.fetchUpdateAsync();
          setAvailable(true);
        }
      } catch {
        // sem internet ou servidor fora: tenta de novo na próxima abertura
      } finally {
        busy = false;
      }
    };
    check();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => sub.remove();
  }, []);

  const apply = useCallback(() => {
    Updates.reloadAsync().catch(() => {});
  }, []);

  return { available, apply };
}
