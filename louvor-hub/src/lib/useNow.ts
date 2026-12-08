import { useEffect, useState } from 'react';

/** Timestamp atual, atualizado a cada `intervalMs` (evita Date.now() durante o render). */
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
