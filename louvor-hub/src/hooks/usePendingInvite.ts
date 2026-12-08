import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { api, qk } from '@/api';
import { Alert } from '@/lib/alert';
import { useInvite } from '@/store/invite';

/** Ao entrar no app, se um líder cadastrou o e-mail desta pessoa, ela já entra na equipe. */
export function useClaimInvitesByEmail(signedIn: boolean) {
  const qc = useQueryClient();
  const done = useRef(false);
  useEffect(() => {
    if (!signedIn) {
      done.current = false;
      return;
    }
    // Quem chegou por um link de convite usa o link (evita usar o mesmo cadastro duas vezes)
    if (done.current || useInvite.getState().pendingCode) return;
    done.current = true;
    api
      .claimInvitesByEmail()
      .then(async (n) => {
        if (n > 0) {
          await qc.invalidateQueries({ queryKey: qk.session });
          Alert.alert('Bem-vindo(a) à equipe!', 'O líder já tinha cadastrado você. Sua escala e suas funções já estão no app.');
        }
      })
      .catch(() => undefined);
  }, [signedIn, qc]);
}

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
