import { useState } from 'react';
import { View } from 'react-native';

import { useMe, useMembers, useSetMemberRole, type MemberWithProfile } from '@/api';
import { StackHeader } from '@/components/navigation/StackHeader';
import { Avatar, Card, ListGroup, ListRow, Screen, Sheet, SkeletonList, Text } from '@/components/ui';
import { canManage, MEMBER_ROLE_LABEL } from '@/lib/roles';
import type { MemberRole } from '@/types/models';
import { useTheme } from '@/theme';
import { Alert } from '@/lib/alert';

const ROLE_HELP: Record<MemberRole, string> = {
  admin: 'Tudo do líder + gerenciar o ministério e permissões',
  leader: 'Cria ensaios, monta setlist e escala, edita cifras',
  member: 'Confirma presença, vê cifras e usa o chat',
};

export default function PermissionsScreen() {
  const t = useTheme();
  const me = useMe();
  const members = useMembers(me.ministry.id);
  const setRole = useSetMemberRole(me.ministry.id);
  const [editing, setEditing] = useState<MemberWithProfile | null>(null);
  const isAdmin = me.role === 'admin';
  const canEdit = canManage(me.role);

  return (
    <Screen>
      <StackHeader title="Permissões da equipe" />
      <Card style={{ marginBottom: 16 }}>
        {(Object.keys(ROLE_HELP) as MemberRole[]).map((r) => (
          <View key={r} style={{ flexDirection: 'row', gap: 8, marginBottom: 6 }}>
            <Text variant="bodySemibold" style={{ width: 110 }}>
              {MEMBER_ROLE_LABEL[r]}
            </Text>
            <Text variant="subtitle" color="textSecondary" style={{ flex: 1 }}>
              {ROLE_HELP[r]}
            </Text>
          </View>
        ))}
      </Card>
      {members.isLoading ? (
        <SkeletonList count={5} />
      ) : (
        <ListGroup>
          {(members.data ?? []).map((m) => (
            <ListRow
              key={m.profileId}
              title={m.profile.fullName}
              subtitle={m.instruments.join(' · ')}
              value={MEMBER_ROLE_LABEL[m.role]}
              right={<Avatar profile={m.profile} size={30} />}
              onPress={
                canEdit && m.profileId !== me.profile.id
                  ? () => (m.role === 'admin' && !isAdmin ? Alert.alert('Sem permissão', 'Só administradores alteram outro administrador.') : setEditing(m))
                  : undefined
              }
            />
          ))}
        </ListGroup>
      )}
      {!canEdit ? (
        <Text variant="caption" color="textMuted" style={{ marginTop: 12 }}>
          Apenas líderes e administradores podem alterar permissões.
        </Text>
      ) : null}

      <Sheet visible={!!editing} onClose={() => setEditing(null)} title={editing?.profile.fullName}>
        <ListGroup>
          {(['member', 'leader', ...(isAdmin ? (['admin'] as const) : [])] as MemberRole[]).map((r) => (
            <ListRow
              key={r}
              title={MEMBER_ROLE_LABEL[r]}
              subtitle={ROLE_HELP[r]}
              value={editing?.role === r ? '✓' : undefined}
              onPress={() => {
                if (editing) setRole.mutate({ profileId: editing.profileId, role: r }, { onError: () => Alert.alert('Não foi possível alterar', 'Tente novamente.') });
                setEditing(null);
              }}
            />
          ))}
        </ListGroup>
      </Sheet>
      <View style={{ height: t.spacing.lg }} />
    </Screen>
  );
}
