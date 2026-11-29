import { Church, LogIn } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { useJoinMinistry, useMe } from '@/api';
import { StackHeader } from '@/components/navigation/StackHeader';
import { Button, Card, ListGroup, ListRow, Screen, SectionHeader, TextField } from '@/components/ui';
import { MEMBER_ROLE_LABEL } from '@/lib/roles';

export default function ChurchScreen() {
  const me = useMe();
  const join = useJoinMinistry();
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
            value={ministry.id === me.ministry.id ? 'Ativo' : undefined}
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
                onSuccess: (m) => {
                  setCode('');
                  Alert.alert('Tudo certo!', `Você agora faz parte de ${m.church}.`);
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
