import { useQueries } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { MessageCircle, Music } from 'lucide-react-native';
import { View } from 'react-native';

import { api, qk, useMe, useMembers, useRehearsals } from '@/api';
import { Card, EmptyState, ErrorState, Screen, SkeletonList, Text } from '@/components/ui';
import { formatChatDay, formatShortDate, formatTime } from '@/lib/format';
import { useNow } from '@/lib/useNow';
import type { Message } from '@/types/models';
import { useTheme } from '@/theme';

function preview(m: Message | undefined, author: string) {
  if (!m) return 'Nenhuma mensagem ainda';
  const body = m.type === 'audio' ? '🎤 Áudio' : m.type === 'image' ? `📷 ${m.content ?? 'Foto'}` : (m.content ?? '').replace(/\*\*/g, '');
  return `${author}: ${body}`;
}

export default function ChatListScreen() {
  const t = useTheme();
  const me = useMe();
  const rehearsals = useRehearsals(me.ministry.id);
  const members = useMembers(me.ministry.id);
  const now = useNow();
  const list = (rehearsals.data ?? []).filter((r) => new Date(r.endsAt).getTime() >= now - 7 * 86_400_000);
  const chats = useQueries({ queries: list.map((r) => ({ queryKey: qk.messages(r.id), queryFn: () => api.listMessages(r.id) })) });
  const nameOf = (id: string) => (id === me.profile.id ? 'Você' : (members.data?.find((m) => m.profileId === id)?.profile.displayName ?? 'Alguém'));

  const rows = list
    .map((r, i) => {
      const msgs = chats[i]?.data ?? [];
      const last = msgs[msgs.length - 1];
      const unread = msgs.filter((m) => m.authorId !== me.profile.id && !m.readBy.includes(me.profile.id)).length;
      return { r, last, unread };
    })
    .sort((a, b) => (b.last?.createdAt ?? '').localeCompare(a.last?.createdAt ?? ''));

  return (
    <Screen>
      <Text variant="display" accessibilityRole="header">
        Chat
      </Text>
      <Text variant="subtitle" color="textSecondary" style={{ marginBottom: 18 }}>
        Uma conversa para cada ensaio
      </Text>
      {rehearsals.isLoading ? (
        <SkeletonList count={4} />
      ) : rehearsals.isError ? (
        <ErrorState onRetry={() => rehearsals.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState icon={MessageCircle} title="Nenhuma conversa" message="Cada ensaio tem um chat próprio. Quando houver ensaios marcados, eles aparecem aqui." />
      ) : (
        <View style={{ gap: 10 }}>
          {rows.map(({ r, last, unread }) => (
            <Card
              key={r.id}
              padding={12}
              onPress={() => router.push(`/ensaio/${r.id}/chat`)}
              accessibilityLabel={`${r.title}${unread ? `, ${unread} não lidas` : ''}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
            >
              <LinearGradient colors={[t.colors.heroFrom, t.colors.heroTo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
                <Music size={21} color="#FFFFFF" strokeWidth={1.9} />
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text variant="title" numberOfLines={1} style={{ flex: 1 }}>
                    {r.title}
                  </Text>
                  <Text variant="caption" color={unread ? 'primary' : 'textMuted'}>
                    {last ? (formatChatDay(last.createdAt) === 'Hoje' ? formatTime(last.createdAt) : formatChatDay(last.createdAt)) : formatShortDate(r.startsAt)}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
                  <Text variant="subtitle" color={unread ? 'text' : 'textSecondary'} numberOfLines={1} style={{ flex: 1 }}>
                    {preview(last, last ? nameOf(last.authorId) : '')}
                  </Text>
                  {unread ? (
                    <View style={{ minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: t.colors.primary, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontFamily: t.fonts.bold, fontSize: 11 }} color="#FFFFFF">
                        {unread}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}
