import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { useInvite } from '@/store/invite';

/**
 * Link de convite (louvor-hub.expo.app/convite/CODIGO).
 * Guarda o código e volta para o início: quem não tem conta cria/entra e o
 * convite é usado automaticamente logo depois (ver usePendingInvite).
 */
export default function InviteLinkScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const setPendingCode = useInvite((s) => s.setPendingCode);
  useEffect(() => {
    if (code) setPendingCode(String(code));
  }, [code, setPendingCode]);
  return <Redirect href="/" />;
}
