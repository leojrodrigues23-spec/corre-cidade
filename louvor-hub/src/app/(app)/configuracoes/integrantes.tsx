import { router } from 'expo-router';
import { Clock, Mail, MessageCircle, UserPlus, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { useMe, useMembers, usePendingMembers } from '@/api';
import { StackHeader } from '@/components/navigation/StackHeader';
import { Avatar, Button, Card, ListGroup, ListRow, Screen, SectionHeader, SkeletonList, Text } from '@/components/ui';
import { formatTimeAgo } from '@/lib/format';
import { canManage, MEMBER_ROLE_LABEL } from '@/lib/roles';
import { useNow } from '@/lib/useNow';
import type { PendingMember, Profile } from '@/types/models';
import { useTheme } from '@/theme';

const asProfile = (p: PendingMember): Profile => ({ id: p.id, fullName: p.name, displayName: p.name, avatarUrl: null, color: 'slate', title: p.title });

function Tag({ icon: Icon, label, color }: { icon: LucideIcon; label: string; color: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Icon size={12} color={color} />
      <Text variant="caption" color={color}>
        {label}
      </Text>
    </View>
  );
}

/** Perfil → Integrantes: quem já está no app e quem foi cadastrado só pelo nome. */
export default function MembersScreen() {
  const t = useTheme();
  const now = useNow();
  const me = useMe();
  const leader = canManage(me.role);
  const members = useMembers(me.ministry.id);
  const pending = usePendingMembers(me.ministry.id, leader);
  const waiting = pending.data ?? [];
  const active = members.data ?? [];

  return (
    <Screen>
      <StackHeader title="Integrantes" />

      {leader ? (
        <Card padding={16} style={{ gap: 12, marginBottom: 8 }}>
          <Text variant="subtitle" color="textSecondary">
            Cadastre a equipe pelo nome. Depois coloque o e-mail ou o WhatsApp de cada um e mande o convite: a pessoa entra já com a função certa.
          </Text>
          <Button label="Adicionar integrante pelo nome" icon={UserPlus} fullWidth onPress={() => router.push('/configuracoes/integrante/novo')} />
        </Card>
      ) : null}

      {leader && (waiting.length > 0 || pending.isLoading) ? (
        <>
          <SectionHeader variant="overline" title={`Ainda não entraram (${waiting.length})`} style={{ marginTop: 16, marginBottom: 8, marginLeft: 4 }} />
          {pending.isLoading ? (
            <SkeletonList count={3} />
          ) : (
            <View style={{ gap: 8 }}>
              {waiting.map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => router.push({ pathname: '/configuracoes/integrante/[id]', params: { id: p.id } })}
                  accessibilityRole="button"
                  accessibilityLabel={`Editar ${p.name}`}
                  style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
                >
                  <Card padding={12} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                    <Avatar profile={asProfile(p)} size={40} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text variant="bodySemibold" weight="bold">
                        {p.name}
                      </Text>
                      <Text variant="caption" color="textSecondary">
                        {[p.title, p.role !== 'member' ? MEMBER_ROLE_LABEL[p.role] : null].filter(Boolean).join(' · ') || p.instruments.join(' · ') || 'Sem função'}
                      </Text>
                      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginTop: 2 }}>
                        {p.invitedAt ? (
                          <Tag icon={Clock} label={`Convite enviado ${formatTimeAgo(p.invitedAt, now)}`} color={t.colors.success} />
                        ) : p.email || p.phone ? (
                          <Tag icon={p.phone ? MessageCircle : Mail} label="Pronto para convidar" color={t.colors.primary} />
                        ) : (
                          <Tag icon={Mail} label="Falta e-mail ou WhatsApp" color={t.colors.textMuted} />
                        )}
                      </View>
                    </View>
                  </Card>
                </Pressable>
              ))}
            </View>
          )}
        </>
      ) : null}

      <SectionHeader variant="overline" title={`No app (${active.length})`} style={{ marginTop: 20, marginBottom: 8, marginLeft: 4 }} />
      {members.isLoading ? (
        <SkeletonList count={4} />
      ) : (
        <ListGroup>
          {active.map((m) => (
            <ListRow
              key={m.profileId}
              title={m.profile.fullName}
              subtitle={[m.profile.title, m.instruments.join(' · ')].filter(Boolean).join(' · ') || undefined}
              value={MEMBER_ROLE_LABEL[m.role]}
              right={<Avatar profile={m.profile} size={30} />}
            />
          ))}
        </ListGroup>
      )}
      {leader ? (
        <Text variant="caption" color="textMuted" style={{ marginTop: 12, marginLeft: 4 }}>
          Para mudar quem é líder ou administrador, use Perfil → Permissões da equipe.
        </Text>
      ) : null}
    </Screen>
  );
}
