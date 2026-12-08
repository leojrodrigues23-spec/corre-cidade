import { useQuery } from '@tanstack/react-query';
import { Ticket } from 'lucide-react-native';
import { View } from 'react-native';

import { api } from '@/api';
import { Card, IconTile, Text } from '@/components/ui';
import { useInvite } from '@/store/invite';

/** Aviso nas telas de entrar/criar conta quando a pessoa chegou por um link de convite. */
export function InviteNotice() {
  const code = useInvite((s) => s.pendingCode);
  const peek = useQuery({ queryKey: ['peekInvite', code], queryFn: () => api.peekInvite(code!), enabled: !!code, staleTime: Infinity, retry: false });
  if (!code) return null;
  const info = peek.data;
  const first = info?.name?.trim().split(/\s+/)[0];
  return (
    <Card padding={14} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <IconTile icon={Ticket} accent="green" size={40} />
      <View style={{ flex: 1 }}>
        <Text variant="bodySemibold" weight="bold">
          {first ? `Olá, ${first}! Você recebeu um convite` : 'Você recebeu um convite'}
        </Text>
        <Text variant="caption" color="textSecondary">
          {info
            ? `Entre ou crie sua conta para entrar na equipe de louvor da ${info.church}${info.kind === 'personal' ? ', já com a sua função' : ''}.`
            : `Entre ou crie sua conta: você vai direto para a equipe (${code}).`}
        </Text>
      </View>
    </Card>
  );
}
