import { router } from 'expo-router';
import { View } from 'react-native';

import type { RehearsalSummary } from '@/api';
import { Card, StatusChip, Text } from '@/components/ui';
import { formatTime, formatWeekdayShort } from '@/lib/format';

import { DateBlock } from './DateBlock';

/** Linha da lista "Próximos ensaios": data, título, "Qua · 20:00 · Sala de Louvor" e minha presença. */
export function RehearsalListItem({ rehearsal }: { rehearsal: RehearsalSummary }) {
  const meta = `${formatWeekdayShort(rehearsal.startsAt)} · ${formatTime(rehearsal.startsAt)} · ${rehearsal.location}`;
  return (
    <Card
      padding={12}
      onPress={() => router.push(`/ensaio/${rehearsal.id}`)}
      accessibilityLabel={`${rehearsal.title}, ${meta}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}
    >
      <DateBlock date={rehearsal.startsAt} />
      <View style={{ flex: 1 }}>
        <Text variant="title" numberOfLines={1}>
          {rehearsal.title}
        </Text>
        <Text variant="subtitle" color="textSecondary" numberOfLines={2}>
          {meta}
        </Text>
      </View>
      {rehearsal.myStatus ? <StatusChip status={rehearsal.myStatus} /> : null}
    </Card>
  );
}
