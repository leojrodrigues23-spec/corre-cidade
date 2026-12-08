import { Church, LogIn } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { useQueryClient } from '@tanstack/react-query';

import { useJoinMinistry, useMe } from '@/api';
import { StackHeader } from '@/components/navigation/StackHeader';
import { Button, Card, ListGroup, ListRow, Screen, SectionHeader, TextField } from '@/components/ui';
import { MEMBER_ROLE_LABEL } from '@/lib/roles';
import { usePreferences } from '@/store/preferences';
import { Alert } from '@/lib/alert';

export default function ChurchScreen() {
  const me = useMe();
  const join = useJoinMinistry();
  const qc = useQueryClient();
  const setActive = usePreferences((p) => p.setActiveMinistry);
  const switchTo = (id: string) => {
    setActive(id);
    qc.invalidateQueries();
  };
  const [code, setCode] = useState('');
  return (
    <Screen>
      <StackHeader title="Igreja e ministério" />
      <SectionHeader variant="overline" title="Meus ministérios" style={{ marginBottom: 8, marginLeft: 4 }} />
      <ListGroup>
        {me.ministries.map(({ ministry, role }) => (
          <ListRow
            key={ministry.id}
            icon={Church}
            accent="cyan"
            title={ministry.church}
            subtitle={`${ministry.name} · ${MEMBER_ROLE_LABEL[role]}`}
            value={ministry.id === me.ministry.id ? 'Ativo' : 'Trocar'}
            onPress={ministry.id === me.ministry.id ? undefined : () => switchTo(ministry.id)}
          />
        ))}
      </ListGroup>

      <SectionHeader variant="overline" title="Entrar em outro ministério" style={{ marginTop: 22, marginBottom: 8, marginLeft: 4 }} />
      <Card>
        <View style={{ gap: 12 }}>
          <TextField label="Código de convite" value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder="Ex.: NOVAVIDA-7K2" autoCapitalize="characters" autoCorrect={false} />
          <Button
            label="Entrar"
            icon={LogIn}
            loading={join.isPending}
            disabled={code.trim().length < 4}
            onPress={() =>
              join.mutate(code, {
                onSuccess: (r) => {
                  setCode('');
                  if (r.status === 'pending') {
                    Alert.alert('Pedido enviado', `Um líder de ${r.church} precisa aprovar sua entrada. Você recebe um aviso quando for aceito.`);
                    return;
                  }
                  switchTo(r.ministryId);
                  Alert.alert('Tudo certo!', `Você agora faz parte de ${r.church}.`);
                },
                onError: (e) => Alert.alert('Não foi possível entrar', e instanceof Error ? e.message : 'Tente novamente.'),
              })
            }
          />
        </View>
      </Card>
    </Screen>
  );
}
