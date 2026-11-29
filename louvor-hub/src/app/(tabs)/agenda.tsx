import { router } from 'expo-router';
import { CalendarDays, CalendarPlus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { RefreshControl, View } from 'react-native';

import { useMe, useRehearsals, type RehearsalSummary } from '@/api';
import { RehearsalListItem } from '@/components/rehearsal/RehearsalListItem';
import { EmptyState, ErrorState, IconButton, Screen, SectionHeader, SegmentedTabs, SkeletonList, Text } from '@/components/ui';
import { formatMonthYear, plural } from '@/lib/format';
import { canManage } from '@/lib/roles';
import { useNow } from '@/lib/useNow';
import { useTheme } from '@/theme';

function groupByMonth(list: RehearsalSummary[]) {
  const groups: { label: string; items: RehearsalSummary[] }[] = [];
  for (const r of list) {
    const label = formatMonthYear(r.startsAt);
    const g = groups[groups.length - 1];
    if (g && g.label === label) g.items.push(r);
    else groups.push({ label, items: [r] });
  }
  return groups;
}

export default function AgendaScreen() {
  const t = useTheme();
  const me = useMe();
  const rehearsals = useRehearsals(me.ministry.id);
  const now = useNow();
  const [tab, setTab] = useState<'next' | 'past'>('next');
  const leader = canManage(me.role);

  const { upcoming, past } = useMemo(() => {
    const all = rehearsals.data ?? [];
    return {
      upcoming: all.filter((r) => new Date(r.endsAt).getTime() >= now),
      past: all.filter((r) => new Date(r.endsAt).getTime() < now).reverse(),
    };
  }, [rehearsals.data, now]);
  const list = tab === 'next' ? upcoming : past;
  const pending = upcoming.filter((r) => r.myStatus === 'pending').length;

  return (
    <Screen refreshControl={<RefreshControl refreshing={rehearsals.isRefetching} onRefresh={() => void rehearsals.refetch()} tintColor={t.colors.primary} />}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
        <View style={{ flex: 1 }}>
          <Text variant="display" accessibilityRole="header">
            Agenda
          </Text>
          <Text variant="subtitle" color="textSecondary">
            {plural(upcoming.length, 'ensaio marcado', 'ensaios marcados')}
            {pending ? ` · ${plural(pending, 'presença pendente', 'presenças pendentes')}` : ''}
          </Text>
        </View>
        {leader ? <IconButton icon={CalendarPlus} accessibilityLabel="Novo ensaio" onPress={() => router.push('/ensaio/novo')} /> : null}
      </View>

      <SegmentedTabs
        variant="light"
        value={tab}
        onChange={setTab}
        tabs={[
          { key: 'next', label: 'Próximos' },
          { key: 'past', label: 'Anteriores' },
        ]}
        style={{ marginBottom: 18 }}
      />

      {rehearsals.isLoading ? (
        <SkeletonList count={4} />
      ) : rehearsals.isError ? (
        <ErrorState onRetry={() => rehearsals.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={tab === 'next' ? 'Nenhum ensaio marcado' : 'Nenhum ensaio anterior'}
          message={tab === 'next' ? (leader ? 'Crie um ensaio e escale a equipe.' : 'Quando o líder marcar um ensaio, ele aparece aqui.') : undefined}
          actionLabel={tab === 'next' && leader ? 'Criar ensaio' : undefined}
          onAction={() => router.push('/ensaio/novo')}
        />
      ) : (
        groupByMonth(list).map((g) => (
          <View key={g.label} style={{ marginBottom: 18 }}>
            <SectionHeader variant="overline" title={g.label} style={{ marginBottom: 8 }} />
            <View style={{ gap: 12 }}>
              {g.items.map((r) => (
                <RehearsalListItem key={r.id} rehearsal={r} />
              ))}
            </View>
          </View>
        ))
      )}
    </Screen>
  );
}
