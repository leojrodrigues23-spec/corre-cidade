import { router } from 'expo-router';
import { Bell, CalendarPlus, Clock, MessageCircle, Users, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { useMe, useRehearsals } from '@/api';
import { StackHeader } from '@/components/navigation/StackHeader';
import { Card, EmptyState, IconTile, Screen, SkeletonList, Text } from '@/components/ui';
import { formatRelativeDay, formatShortDate, formatTime } from '@/lib/format';
import type { AccentName } from '@/theme';

type Item = { id: string; icon: LucideIcon; accent: AccentName; title: string; body: string; when: string; href: string };

/** Central de notificações (as mesmas que chegam por push). */
export default function NotificationsScreen() {
  const me = useMe();
  const rehearsals = useRehearsals(me.ministry.id);
  const list = rehearsals.data ?? [];
  const items: Item[] = [];
  const next = list[0];
  if (next) {
    items.push({ id: 'rem', icon: Clock, accent: 'amber', title: 'Lembrete de ensaio', body: `${next.title} ${formatRelativeDay(next.startsAt)} às ${formatTime(next.startsAt)}.`, when: 'agora', href: `/ensaio/${next.id}` });
    items.push({ id: 'chat', icon: MessageCircle, accent: 'cyan', title: 'Nova mensagem no chat', body: 'Lucas Mendes enviou uma foto no Chat do Ensaio.', when: 'hoje', href: `/ensaio/${next.id}/chat` });
  }
  list
    .filter((r) => r.myStatus === 'pending')
    .forEach((r) => items.push({ id: `esc-${r.id}`, icon: Users, accent: 'pink', title: 'Você foi escalado(a)', body: `${r.title} · ${formatShortDate(r.startsAt)}. Confirme sua presença.`, when: 'ontem', href: `/ensaio/${r.id}?aba=escala` }));
  const last = list[list.length - 1];
  if (last) items.push({ id: 'new', icon: CalendarPlus, accent: 'purple', title: 'Novo ensaio marcado', body: `${last.title} em ${formatShortDate(last.startsAt)}.`, when: 'há 2 dias', href: `/ensaio/${last.id}` });

  return (
    <Screen>
      <StackHeader title="Notificações" />
      {rehearsals.isLoading ? (
        <SkeletonList count={4} />
      ) : items.length === 0 ? (
        <EmptyState icon={Bell} title="Tudo em dia" message="Avisos de ensaios, escalas e mensagens aparecem aqui." />
      ) : (
        <View style={{ gap: 10 }}>
          {items.map((n) => (
            <Card key={n.id} padding={14} onPress={() => router.push(n.href as never)} style={{ flexDirection: 'row', gap: 12 }} accessibilityLabel={`${n.title}. ${n.body}`}>
              <IconTile icon={n.icon} accent={n.accent} size={40} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <Text variant="bodySemibold" weight="bold" style={{ flex: 1 }}>
                    {n.title}
                  </Text>
                  <Text variant="caption" color="textMuted">
                    {n.when}
                  </Text>
                </View>
                <Text variant="subtitle" color="textSecondary">
                  {n.body}
                </Text>
              </View>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}
