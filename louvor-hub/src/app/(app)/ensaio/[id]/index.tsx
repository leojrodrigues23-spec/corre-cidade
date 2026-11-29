import { router, useLocalSearchParams } from 'expo-router';
import { Check, Music, Pencil, Share2, X } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Share, View } from 'react-native';
import DraggableFlatList from 'react-native-draggable-flatlist';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  useAssignRole,
  useMe,
  useRehearsal,
  useRemoveFromSetlist,
  useReorderSetlist,
  useRoster,
  useSetlist,
  useSetRoleStatus,
  type RosterItem,
} from '@/api';
import { MemberPickerSheet } from '@/components/rehearsal/MemberPickerSheet';
import { RehearsalHeader, type RehearsalTab } from '@/components/rehearsal/RehearsalHeader';
import { RoleRow } from '@/components/rehearsal/RoleRow';
import { SetlistItem } from '@/components/rehearsal/SetlistItem';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  FAB,
  ListGroup,
  ListRow,
  ProgressBar,
  SectionHeader,
  Sheet,
  SkeletonList,
  Text,
} from '@/components/ui';
import { formatLongDate, formatTimeRange, plural } from '@/lib/format';
import { canManage, ROLE_META } from '@/lib/roles';
import type { RoleKey } from '@/types/models';
import { useTheme } from '@/theme';

export default function RehearsalDetailScreen() {
  const { id, aba } = useLocalSearchParams<{ id: string; aba?: string }>();
  const t = useTheme();
  const me = useMe();
  const isLeader = canManage(me.role);
  const rehearsal = useRehearsal(id);
  const [tab, setTab] = useState<RehearsalTab>(aba === 'escala' ? 'escala' : 'musicas');
  const [menuOpen, setMenuOpen] = useState(false);

  const onTabChange = (next: RehearsalTab) => {
    if (next === 'chat') router.push(`/ensaio/${id}/chat`);
    else setTab(next);
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <RehearsalHeader rehearsal={rehearsal.data} tab={tab} onTabChange={onTabChange} onMenu={() => setMenuOpen(true)} />
      {rehearsal.isError ? (
        <ErrorState message="Não encontramos este ensaio. Ele pode ter sido excluído." onRetry={() => rehearsal.refetch()} />
      ) : tab === 'musicas' ? (
        <SongsTab rehearsalId={id} isLeader={isLeader} />
      ) : (
        <RosterTab rehearsalId={id} isLeader={isLeader} />
      )}

      <Sheet visible={menuOpen} onClose={() => setMenuOpen(false)} title="Opções do ensaio">
        <ListGroup>
          <ListRow
            icon={Share2}
            title="Compartilhar ensaio"
            onPress={() => {
              setMenuOpen(false);
              const r = rehearsal.data;
              if (r) Share.share({ message: `${r.title}\n${formatLongDate(r.startsAt)} · ${formatTimeRange(r.startsAt, r.endsAt)}\n${r.location} · ${r.church}` });
            }}
          />
          {isLeader ? (
            <ListRow
              icon={Pencil}
              accent="blue"
              title="Editar dados do ensaio"
              onPress={() => {
                setMenuOpen(false);
                Alert.alert('Em breve', 'A edição de data e local chega junto com a conexão ao Supabase.');
              }}
            />
          ) : null}
        </ListGroup>
      </Sheet>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Aba Músicas
// ---------------------------------------------------------------------------
function SongsTab({ rehearsalId, isLeader }: { rehearsalId: string; isLeader: boolean }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const setlist = useSetlist(rehearsalId);
  const reorder = useReorderSetlist(rehearsalId);
  const remove = useRemoveFromSetlist(rehearsalId);
  const [editing, setEditing] = useState(false);

  const items = setlist.data ?? [];
  const minutes = Math.round(items.reduce((acc, i) => acc + (i.song.durationSec ?? 300), 0) / 60);

  const header = (
    <SectionHeader
      title="Setlist"
      subtitle={items.length ? `${plural(items.length, 'música')} · aprox. ${minutes} min` : 'Nenhuma música ainda'}
      actionLabel={isLeader && items.length > 1 ? (editing ? 'Concluir' : 'Reordenar') : undefined}
      actionIcon={editing ? <Check size={16} color={t.colors.primary} strokeWidth={2.4} /> : <Pencil size={16} color={t.colors.primary} strokeWidth={2} />}
      onAction={() => setEditing((e) => !e)}
      style={{ marginBottom: 12 }}
    />
  );

  if (setlist.isLoading) {
    return (
      <View style={{ padding: t.spacing.screen }}>
        {header}
        <SkeletonList count={5} />
      </View>
    );
  }
  if (setlist.isError) return <ErrorState onRetry={() => setlist.refetch()} />;

  return (
    <View style={{ flex: 1 }}>
      <DraggableFlatList
        data={items}
        keyExtractor={(i) => i.id}
        onDragEnd={({ data }) => reorder.mutate(data)}
        activationDistance={editing ? 0 : 12}
        containerStyle={{ flex: 1 }}
        contentContainerStyle={{ padding: t.spacing.screen, paddingBottom: 110 + insets.bottom }}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <EmptyState
            icon={Music}
            title="Setlist vazio"
            message={isLeader ? 'Adicione músicas do repertório para montar o ensaio.' : 'O líder ainda não montou o setlist.'}
          />
        }
        renderItem={({ item, drag, isActive, getIndex }) => (
          <SetlistItem
            item={item}
            index={getIndex() ?? 0}
            canEdit={isLeader}
            editing={editing}
            isActive={isActive}
            drag={drag}
            onRemove={() =>
              Alert.alert('Remover música', `Tirar "${item.song.title}" do setlist?`, [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Remover', style: 'destructive', onPress: () => remove.mutate(item.id) },
              ])
            }
          />
        )}
      />
      {isLeader && !editing ? (
        <FAB label="Adicionar música" respectSafeArea onPress={() => router.push(`/ensaio/${rehearsalId}/adicionar`)} />
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Aba Escala
// ---------------------------------------------------------------------------
function RosterTab({ rehearsalId, isLeader }: { rehearsalId: string; isLeader: boolean }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const me = useMe();
  const roster = useRoster(rehearsalId);
  const rehearsal = useRehearsal(rehearsalId);
  const setStatus = useSetRoleStatus(rehearsalId);
  const assign = useAssignRole(rehearsalId);
  const [picking, setPicking] = useState<RosterItem | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [statusSheet, setStatusSheet] = useState<RosterItem | null>(null);

  const items = useMemo(() => roster.data ?? [], [roster.data]);
  const stats = useMemo(() => {
    const filled = items.filter((i) => i.member);
    return {
      total: items.length,
      confirmed: filled.filter((i) => i.status === 'confirmed').length,
      pending: filled.filter((i) => i.status === 'pending').length,
      open: items.length - filled.length,
    };
  }, [items]);
  const myRoles = items.filter((i) => i.memberId === me.profile.id);
  const myPending = myRoles.find((i) => i.status === 'pending');

  useEffect(() => {
    if (setStatus.isError) Alert.alert('Não foi possível atualizar', 'Tente novamente em instantes.');
  }, [setStatus.isError]);

  const share = () => {
    const r = rehearsal.data;
    const lines = items.map((i) => `• ${ROLE_META[i.role].label}: ${i.member?.fullName ?? 'vago'}${i.member ? ` (${i.status === 'confirmed' ? '✓' : i.status === 'declined' ? '✗' : '…'})` : ''}`);
    Share.share({ message: `Escala — ${r?.title ?? 'Ensaio'}\n${r ? formatLongDate(r.startsAt) : ''}\n\n${lines.join('\n')}` });
  };

  if (roster.isLoading) {
    return (
      <View style={{ padding: t.spacing.screen }}>
        <SkeletonList count={6} />
      </View>
    );
  }
  if (roster.isError) return <ErrorState onRetry={() => roster.refetch()} />;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: t.spacing.screen, paddingBottom: 110 + insets.bottom, gap: 14 }} showsVerticalScrollIndicator={false}>
        {myPending ? (
          <Card style={{ borderWidth: 1.5, borderColor: t.colors.primaryMuted }}>
            <Text variant="title">Você foi escalado(a)</Text>
            <Text variant="subtitle" color="textSecondary" style={{ marginTop: 2 }}>
              Função: {ROLE_META[myPending.role].label}. Confirme sua presença para o líder.
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <Button label="Recusar" icon={X} variant="muted" style={{ flex: 1 }} onPress={() => setStatus.mutate({ roleId: myPending.id, status: 'declined' })} />
              <Button
                label="Confirmar"
                icon={Check}
                style={{ flex: 1 }}
                loading={setStatus.isPending}
                onPress={() => setStatus.mutate({ roleId: myPending.id, status: 'confirmed' })}
              />
            </View>
          </Card>
        ) : null}

        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
            <Text variant="bodySemibold" weight="bold">
              {stats.confirmed} de {stats.total} confirmados
            </Text>
            <Text variant="subtitle" color="textSecondary">
              {stats.open ? plural(stats.open, 'vaga aberta', 'vagas abertas') : 'Escala completa'}
            </Text>
          </View>
          <ProgressBar total={stats.total} confirmed={stats.confirmed} pending={stats.pending} />
        </Card>

        {items.length ? (
          <ListGroup>
            {items.map((item) => (
              <RoleRow
                key={item.id}
                item={item}
                canManage={isLeader}
                isMe={item.memberId === me.profile.id}
                onInvite={() => setPicking(item)}
                onPressStatus={() => setStatusSheet(item)}
              />
            ))}
          </ListGroup>
        ) : (
          <EmptyState title="Escala vazia" message="Nenhuma função foi definida para este ensaio." />
        )}
      </ScrollView>

      {/* Barra inferior */}
      <View style={{ position: 'absolute', left: t.spacing.screen, right: t.spacing.screen, bottom: insets.bottom + 12, flexDirection: 'row', gap: 12 }}>
        <Pressable
          onPress={share}
          accessibilityRole="button"
          accessibilityLabel="Compartilhar escala"
          style={({ pressed }) => ({
            width: 56,
            height: 56,
            borderRadius: t.radii.lg,
            backgroundColor: t.colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.7 : 1,
            ...t.shadows.card,
          })}
        >
          <Share2 size={20} color={t.colors.text} strokeWidth={1.9} />
        </Pressable>
        {isLeader ? <Button label="Editar Escala" icon={Pencil} variant="dark" size="lg" style={{ flex: 1, borderRadius: t.radii.lg }} onPress={() => setEditOpen(true)} /> : null}
      </View>

      {/* Editar escala: lista de funções */}
      <Sheet visible={editOpen} onClose={() => setEditOpen(false)} title="Editar Escala">
        <ListGroup>
          {items.map((i) => (
            <ListRow
              key={i.id}
              icon={ROLE_META[i.role].icon}
              accent="slate"
              title={ROLE_META[i.role].label}
              value={i.member?.fullName ?? 'Vago'}
              onPress={() => {
                setEditOpen(false);
                setPicking(i);
              }}
            />
          ))}
        </ListGroup>
      </Sheet>

      <MemberPickerSheet
        role={(picking?.role as RoleKey) ?? null}
        currentMemberId={picking?.memberId ?? null}
        onClose={() => setPicking(null)}
        onPick={(memberId) => {
          if (picking) assign.mutate({ role: picking.role, memberId });
          setPicking(null);
        }}
      />

      {/* Mudar minha presença */}
      <Sheet visible={!!statusSheet} onClose={() => setStatusSheet(null)} title="Sua presença">
        <Text variant="body" color="textSecondary" style={{ marginBottom: 16 }}>
          {statusSheet ? `Você está escalado(a) como ${ROLE_META[statusSheet.role].label}.` : ''}
        </Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button
            label="Não poderei ir"
            icon={X}
            variant="danger"
            style={{ flex: 1 }}
            onPress={() => {
              if (statusSheet) setStatus.mutate({ roleId: statusSheet.id, status: 'declined' });
              setStatusSheet(null);
            }}
          />
          <Button
            label="Confirmar"
            icon={Check}
            style={{ flex: 1 }}
            onPress={() => {
              if (statusSheet) setStatus.mutate({ roleId: statusSheet.id, status: 'confirmed' });
              setStatusSheet(null);
            }}
          />
        </View>
      </Sheet>
    </View>
  );
}
