import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, EllipsisVertical, MessageCircle, Music, Phone } from 'lucide-react-native';
import { useMemo } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api, useMe, useMembers, useRehearsal, useSendMessage } from '@/api';
import { useChat } from '@/api/useChat';
import { Composer, type ComposerSend } from '@/components/chat/Composer';
import { DateSeparator, MessageBubble } from '@/components/chat/MessageBubble';
import { TypingIndicator } from '@/components/chat/TypingIndicator';
import { EmptyState, ErrorState, IconButton, SkeletonList, Text } from '@/components/ui';
import { formatChatDay } from '@/lib/format';
import type { Message, Profile } from '@/types/models';
import { useTheme } from '@/theme';

type Row = { kind: 'date'; id: string; label: string } | { kind: 'msg'; id: string; message: Message; showName: boolean; showAvatar: boolean };

function buildRows(messages: Message[]): Row[] {
  const rows: Row[] = [];
  let lastDay = '';
  messages.forEach((m, i) => {
    const day = new Date(m.createdAt).toDateString();
    if (day !== lastDay) {
      rows.push({ kind: 'date', id: `d-${day}`, label: formatChatDay(m.createdAt) });
      lastDay = day;
    }
    const prev = messages[i - 1];
    const next = messages[i + 1];
    const sameAsPrev = prev && prev.authorId === m.authorId && new Date(prev.createdAt).toDateString() === day;
    const sameAsNext = next && next.authorId === m.authorId && new Date(next.createdAt).toDateString() === day;
    rows.push({ kind: 'msg', id: m.id, message: m, showName: !sameAsPrev, showAvatar: !sameAsNext });
  });
  return rows.reverse(); // lista invertida: mais recentes embaixo
}

export default function RehearsalChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const me = useMe();
  const rehearsal = useRehearsal(id);
  const members = useMembers(me.ministry.id);
  const { messages, online, typing } = useChat(id, me.profile.id);
  const send = useSendMessage(id);

  const people = useMemo(() => {
    const map = new Map<string, Profile>();
    (members.data ?? []).forEach((m) => map.set(m.profileId, m.profile));
    map.set(me.profile.id, me.profile);
    return map;
  }, [members.data, me.profile]);

  const rows = useMemo(() => buildRows(messages.data ?? []), [messages.data]);
  const typingNames = typing.map((pid) => people.get(pid)?.displayName ?? 'Alguém');

  const onSend = (m: ComposerSend) =>
    send.mutate(m, { onError: () => Alert.alert('Mensagem não enviada', 'Verifique sua conexão e tente novamente.') });

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.colors.chatBackground }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header */}
      <View
        style={{
          paddingTop: insets.top + 6,
          paddingBottom: 10,
          paddingHorizontal: 12,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          backgroundColor: t.colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: t.colors.divider,
        }}
      >
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace(`/ensaio/${id}`))} accessibilityRole="button" accessibilityLabel="Voltar" style={{ width: 36, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <ChevronLeft size={26} color={t.colors.text} strokeWidth={2} />
        </Pressable>
        <LinearGradient colors={[t.colors.heroFrom, t.colors.heroTo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }}>
          <Music size={20} color="#FFFFFF" strokeWidth={1.9} />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <Text variant="title" style={{ fontSize: 17 }} numberOfLines={1} accessibilityRole="header">
            Chat do Ensaio
          </Text>
          <Text variant="subtitle" color="textSecondary" numberOfLines={1}>
            {rehearsal.data?.serviceType ?? '…'} ·{' '}
            <Text variant="subtitle" color="online" weight="semibold">
              {online.length} online
            </Text>
          </Text>
        </View>
        <IconButton icon={Phone} variant="muted" size={40} accessibilityLabel="Chamada de voz" onPress={() => Alert.alert('Em breve', 'Chamadas de voz da equipe ainda não estão disponíveis.')} />
        <IconButton icon={EllipsisVertical} variant="muted" size={40} accessibilityLabel="Detalhes do ensaio" onPress={() => router.push(`/ensaio/${id}`)} />
      </View>

      {/* Mensagens */}
      {messages.isLoading ? (
        <View style={{ padding: 16 }}>
          <SkeletonList count={4} />
        </View>
      ) : messages.isError ? (
        <ErrorState onRetry={() => messages.refetch()} />
      ) : (
        <FlatList
          inverted
          data={rows}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ paddingHorizontal: 14, paddingVertical: 12, flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={<TypingIndicator names={typingNames} />}
          ListEmptyComponent={
            <View style={{ transform: [{ scaleY: -1 }] }}>
              <EmptyState icon={MessageCircle} title="Nenhuma mensagem ainda" message="Combine horários, mande áudios do tom e fotos do palco aqui." />
            </View>
          }
          renderItem={({ item }) =>
            item.kind === 'date' ? (
              <DateSeparator label={item.label} />
            ) : (
              <MessageBubble
                message={item.message}
                author={people.get(item.message.authorId) ?? null}
                mine={item.message.authorId === me.profile.id}
                showName={item.showName}
                showAvatar={item.showAvatar}
                read={item.message.readBy.some((r) => r !== me.profile.id)}
              />
            )
          }
        />
      )}

      <Composer onSend={onSend} onTyping={(v) => api.setTyping(id, v)} />
    </KeyboardAvoidingView>
  );
}
