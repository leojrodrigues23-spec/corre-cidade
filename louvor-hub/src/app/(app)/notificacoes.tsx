import { router } from 'expo-router';
import { Bell, CalendarPlus, CheckCheck, Clock, Lightbulb, MessageCircle, PartyPopper, UserPlus, Users, type LucideIcon } from 'lucide-react-native';
import { useEffect } from 'react';
import { RefreshControl, View } from 'react-native';

import { useMarkNotificationsRead, useNotifications } from '@/api';
import { StackHeader } from '@/components/navigation/StackHeader';
import { Card, EmptyState, ErrorState, IconButton, IconTile, Screen, SectionHeader, SkeletonList, Text } from '@/components/ui';
import { formatTimeAgo } from '@/lib/format';
import { useNow } from '@/lib/useNow';
import type { AppNotification, NotificationKind } from '@/types/models';
import { useTheme, type AccentName } from '@/theme';

const KIND: Record<NotificationKind, { icon: LucideIcon; accent: AccentName }> = {
  new_rehearsal: { icon: CalendarPlus, accent: 'purple' },
  scheduled: { icon: Users, accent: 'pink' },
  reminder: { icon: Clock, accent: 'amber' },
  chat: { icon: MessageCircle, accent: 'cyan' },
  join_request: { icon: UserPlus, accent: 'blue' },
  join_approved: { icon: PartyPopper, accent: 'green' },
  suggestion: { icon: Lightbulb, accent: 'amber' },
};

function Item({ n, now, onPress }: { n: AppNotification; now: number; onPress: () => void }) {
  const t = useTheme();
  const k = KIND[n.kind] ?? KIND.new_rehearsal;
  const unread = !n.readAt;
  return (
    <Card padding={14} onPress={onPress} style={{ flexDirection: 'row', gap: 12 }} accessibilityLabel={`${unread ? 'Nova: ' : ''}${n.title}. ${n.body}`}>
      <IconTile icon={k.icon} accent={k.accent} size={40} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text variant="bodySemibold" weight="bold" style={{ flex: 1 }} numberOfLines={1}>
            {n.title}
          </Text>
          <Text variant="caption" color={unread ? 'primary' : 'textMuted'}>
            {formatTimeAgo(n.createdAt, now)}
          </Text>
          {unread ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.colors.primary }} /> : null}
        </View>
        <Text variant="subtitle" color="textSecondary" numberOfLines={3}>
          {n.body}
        </Text>
      </View>
    </Card>
  );
}

/** Central de notificações (as mesmas que chegam por push). */
export default function NotificationsScreen() {
  const t = useTheme();
  const now = useNow(30_000);
  const list = useNotifications();
  const markRead = useMarkNotificationsRead();
  const items = list.data ?? [];
  const fresh = items.filter((n) => !n.readAt);
  const old = items.filter((n) => n.readAt);

  // marca como lidas alguns segundos depois de abrir (o destaque ainda aparece)
  const unreadCount = fresh.length;
  useEffect(() => {
    if (!unreadCount) return;
    const id = setTimeout(() => markRead.mutate(undefined), 2500);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unreadCount]);

  const open = (n: AppNotification) => {
    if (!n.readAt) markRead.mutate([n.id]);
    if (n.url) router.push(n.url as never);
  };

  return (
    <Screen refreshControl={<RefreshControl refreshing={list.isRefetching} onRefresh={() => void list.refetch()} tintColor={t.colors.primary} />}>
      <StackHeader
        title="Notificações"
        right={fresh.length ? <IconButton icon={CheckCheck} accessibilityLabel="Marcar todas como lidas" onPress={() => markRead.mutate(undefined)} /> : undefined}
      />
      {list.isLoading ? (
        <SkeletonList count={5} />
      ) : list.isError ? (
        <ErrorState onRetry={() => list.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState icon={Bell} title="Tudo em dia" message="Avisos de novos ensaios, escalas, lembretes e mensagens aparecem aqui." />
      ) : (
        <View style={{ gap: 10 }}>
          {fresh.length ? <SectionHeader variant="overline" title="Novas" style={{ marginLeft: 4 }} /> : null}
          {fresh.map((n) => (
            <Item key={n.id} n={n} now={now} onPress={() => open(n)} />
          ))}
          {old.length ? <SectionHeader variant="overline" title="Anteriores" style={{ marginLeft: 4, marginTop: fresh.length ? 10 : 0 }} /> : null}
          {old.map((n) => (
            <Item key={n.id} n={n} now={now} onPress={() => open(n)} />
          ))}
        </View>
      )}
    </Screen>
  );
}
