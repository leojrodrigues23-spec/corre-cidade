import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { api, qk } from '@/api';
import { Alert } from '@/lib/alert';
import { useInvite } from '@/store/invite';

/** Assim que a pessoa está logada, usa o convite que veio pelo link. */
export function usePendingInvite(signedIn: boolean) {
  const qc = useQueryClient();
  const code = useInvite((s) => s.pendingCode);
  const running = useRef(false);

  useEffect(() => {
    if (!signedIn || !code || running.current) return;
    running.current = true;
    api
      .joinMinistry(code)
      .then(async (r) => {
        await Promise.all([
          qc.invalidateQueries({ queryKey: qk.session }),
          qc.invalidateQueries({ queryKey: qk.myJoinRequests }),
        ]);
        if (r.status === 'joined') Alert.alert('Bem-vindo(a) à equipe!', `Você agora faz parte do ${r.name} (${r.church}).`);
      })
      .catch((e) => Alert.alert('Convite não funcionou', e instanceof Error ? e.message : 'Peça um novo link para o líder.'))
      .finally(() => {
        useInvite.getState().setPendingCode(null);
        running.current = false;
      });
  }, [signedIn, code, qc]);
}
