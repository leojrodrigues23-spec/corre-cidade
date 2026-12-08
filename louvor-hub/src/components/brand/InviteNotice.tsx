import { Ticket } from 'lucide-react-native';
import { View } from 'react-native';

import { Card, IconTile, Text } from '@/components/ui';
import { useInvite } from '@/store/invite';

/** Aviso nas telas de entrar/criar conta quando a pessoa chegou por um link de convite. */
export function InviteNotice() {
  const code = useInvite((s) => s.pendingCode);
  if (!code) return null;
  return (
    <Card padding={14} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <IconTile icon={Ticket} accent="green" size={40} />
      <View style={{ flex: 1 }}>
        <Text variant="bodySemibold" weight="bold">
          Você recebeu um convite
        </Text>
        <Text variant="caption" color="textSecondary">
          Entre ou crie sua conta: você vai direto para a equipe ({code}).
        </Text>
      </View>
    </Card>
  );
}
