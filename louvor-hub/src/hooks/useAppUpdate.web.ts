import { useCallback, useEffect, useState } from 'react';

/** Identificador desta versão do site (definido na publicação; vazio em desenvolvimento). */
const BUILD_ID = process.env.EXPO_PUBLIC_BUILD_ID ?? '';
const CHECK_EVERY_MS = 5 * 60_000;

/**
 * PWA: compara a versão aberta com /version.json publicado junto com o site.
 * Confere ao abrir, a cada 5 minutos e quando o app volta para a tela.
 */
export function useAppUpdate() {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (!BUILD_ID || typeof window === 'undefined') return;
    const check = async () => {
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const { build } = (await res.json()) as { build?: string };
        if (build && build !== BUILD_ID) setAvailable(true);
      } catch {
        // offline: confere de novo depois
      }
    };
    check();
    const id = setInterval(check, CHECK_EVERY_MS);
    const onVisible = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const apply = useCallback(() => window.location.reload(), []);
  return { available, apply };
}
