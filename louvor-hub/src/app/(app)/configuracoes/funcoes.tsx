import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useMe, useUpdateMyInstruments } from '@/api';
import { StackHeader } from '@/components/navigation/StackHeader';
import { Button, Chip, Screen, Text } from '@/components/ui';
import { INSTRUMENTS, MEMBER_ROLE_LABEL } from '@/lib/roles';
import { Alert } from '@/lib/alert';

export default function MyRolesScreen() {
  const me = useMe();
  const update = useUpdateMyInstruments(me.ministry.id);
  const [selected, setSelected] = useState<string[]>(me.instruments);
  const toggle = (i: string) => setSelected((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]));
  return (
    <Screen>
      <StackHeader title="Funções e instrumentos" />
      <Text variant="body" color="textSecondary" style={{ marginBottom: 16 }}>
        O líder usa essa lista para sugerir você na escala. Seu papel no ministério: <Text variant="bodySemibold">{MEMBER_ROLE_LABEL[me.role]}</Text>.
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
        {INSTRUMENTS.map((i) => (
          <Chip key={i} label={i} selected={selected.includes(i)} onPress={() => toggle(i)} />
        ))}
      </View>
      <Button
        label="Salvar"
        fullWidth
        loading={update.isPending}
        onPress={() => update.mutate(selected, { onSuccess: () => router.back(), onError: () => Alert.alert('Não foi possível salvar', 'Tente novamente.') })}
      />
    </Screen>
  );
}
