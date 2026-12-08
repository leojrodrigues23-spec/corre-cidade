import { router } from 'expo-router';
import { Bell, CalendarPlus, MessageCircle, Mic, Music, Users, type LucideIcon } from 'lucide-react-native';
import { Pressable, RefreshControl, View } from 'react-native';

import { useMe, useRehearsals, useUnreadNotifications } from '@/api';
import { Logo } from '@/components/brand/Logo';
import { NextRehearsalCard } from '@/components/rehearsal/NextRehearsalCard';
import { RehearsalListItem } from '@/components/rehearsal/RehearsalListItem';
import { ToolCards } from '@/components/tools/ToolCards';
import {
  Avatar,
  Card,
  EmptyState,
  ErrorState,
  IconButton,
  IconTile,
  Screen,
  SectionHeader,
  Skeleton,
  SkeletonList,
  Text,
} from '@/components/ui';
import { greeting } from '@/lib/format';
import { canManage } from '@/lib/roles';
import { useNow } from '@/lib/useNow';
import { useTheme, type AccentName } from '@/theme';

function Shortcut({ icon, label, accent, onPress }: { icon: LucideIcon; label: string; accent: AccentName; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ alignItems: 'center', gap: 8, flex: 1, opacity: pressed ? 0.7 : 1 })}>
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 20,
          backgroundColor: t.colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
          ...t.shadows.card,
          ...(t.scheme === 'dark' ? { borderWidth: 1, borderColor: t.colors.border } : null),
        }}
      >
        <IconTile icon={icon} accent={accent} size={44} iconSize={22} radius={14} />
      </View>
      <Text variant="caption" weight="semibold" style={{ fontSize: 13 }}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function HomeScreen() {
  const t = useTheme();
  const me = useMe();
  const rehearsals = useRehearsals(me.ministry.id);
  const unreadNotifications = useUnreadNotifications();

  const now = useNow();
  const upcoming = (rehearsals.data ?? []).filter((r) => new Date(r.endsAt).getTime() >= now);
  const next = upcoming[0];
  const rest = upcoming.slice(1, 4);
  const mine = upcoming.find((r) => r.myStatus && r.myStatus !== 'declined') ?? next;

  return (
    <Screen refreshControl={<RefreshControl refreshing={rehearsals.isRefetching} onRefresh={() => void rehearsals.refetch()} tintColor={t.colors.primary} />}>
      {/* Cabeçalho */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <Logo />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <IconButton
            icon={Bell}
            accessibilityLabel={unreadNotifications ? `Notificações, ${unreadNotifications} novas` : 'Notificações'}
            onPress={() => router.push('/notificacoes')}
            badge={
              unreadNotifications ? (
                <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: t.colors.danger, borderWidth: 1.5, borderColor: t.colors.surface }} />
              ) : undefined
            }
          />
          <Pressable onPress={() => router.push('/perfil')} accessibilityRole="button" accessibilityLabel="Meu perfil" hitSlop={4}>
            <Avatar profile={me.profile} size={44} />
          </Pressable>
        </View>
      </View>

      <Text variant="body" color="textSecondary">
        {greeting()},
      </Text>
      <Text variant="h1" style={{ marginBottom: 18 }}>
        {me.profile.fullName}
      </Text>

      {/* Próximo ensaio */}
      {rehearsals.isLoading ? (
        <Skeleton height={224} radius={20} />
      ) : rehearsals.isError ? (
        <ErrorState onRetry={() => rehearsals.refetch()} />
      ) : next ? (
        <NextRehearsalCard rehearsal={next} />
      ) : (
        <Card>
          <EmptyState
            icon={CalendarPlus}
            title="Nenhum ensaio marcado"
            message={canManage(me.role) ? 'Crie o próximo ensaio e monte o setlist da equipe.' : 'Quando o líder marcar um ensaio, ele aparece aqui.'}
            actionLabel={canManage(me.role) ? 'Criar ensaio' : undefined}
            onAction={() => router.push('/ensaio/novo')}
          />
        </Card>
      )}

      {/* Atalhos */}
      <View style={{ flexDirection: 'row', marginTop: 22, marginBottom: 24 }}>
        <Shortcut icon={Mic} label="Meu Ensaio" accent="purple" onPress={() => mine && router.push(`/ensaio/${mine.id}`)} />
        <Shortcut icon={Music} label="Repertório" accent="blue" onPress={() => router.push('/repertorio')} />
        <Shortcut icon={MessageCircle} label="Chat" accent="cyan" onPress={() => (next ? router.push(`/ensaio/${next.id}/chat`) : router.push('/chat'))} />
        <Shortcut icon={Users} label="Escala" accent="pink" onPress={() => next && router.push({ pathname: '/ensaio/[id]', params: { id: next.id, aba: 'escala' } })} />
      </View>

      {/* Próximos ensaios */}
      <SectionHeader title="Próximos ensaios" actionLabel="Ver todos" onAction={() => router.push('/agenda')} style={{ marginBottom: 12 }} />
      {rehearsals.isLoading ? (
        <SkeletonList count={3} />
      ) : rest.length ? (
        <View style={{ gap: 12 }}>
          {rest.map((r) => (
            <RehearsalListItem key={r.id} rehearsal={r} />
          ))}
        </View>
      ) : (
        <Text variant="subtitle" color="textSecondary">
          Nenhum outro ensaio agendado.
        </Text>
      )}

      {/* Ferramentas */}
      <SectionHeader title="Ferramentas" style={{ marginTop: 26, marginBottom: 12 }} />
      <ToolCards />
    </Screen>
  );
}
