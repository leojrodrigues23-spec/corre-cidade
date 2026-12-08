import { View } from 'react-native';

import type { RosterItem } from '@/api';
import { Avatar, StatusChip, Text } from '@/components/ui';
import { ROLE_META } from '@/lib/roles';
import { isGuestProfile } from '@/types/models';
import { useTheme } from '@/theme';

type Props = { item: RosterItem; canManage: boolean; isMe: boolean; onInvite: () => void; onPressStatus?: () => void };

/** Linha da escala: ícone da função, avatar, função + membro e status. */
export function RoleRow({ item, canManage, isMe, onInvite, onPressStatus }: Props) {
  const t = useTheme();
  const meta = ROLE_META[item.role];
  const Icon = meta.icon;
  const vacant = !item.member;
  const guest = isGuestProfile(item.member);
  return (
    <View
      accessibilityLabel={`${meta.label}: ${vacant ? 'vago' : `${item.member!.fullName}, ${item.status}`}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, minHeight: 62, paddingVertical: 8 }}
    >
      <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: t.colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={18} color={t.colors.textSecondary} strokeWidth={1.7} />
      </View>
      <Avatar profile={item.member} size={36} />
      <View style={{ flex: 1 }}>
        <Text variant="caption" color="textMuted">
          {meta.label}
        </Text>
        {vacant ? (
          <Text variant="bodySemibold" color="textMuted" style={{ fontStyle: 'italic' }}>
            Vago
          </Text>
        ) : (
          <Text variant="bodySemibold" weight="bold" numberOfLines={1}>
            {item.member!.fullName}
            {isMe ? <Text variant="caption" color="primary"> (você)</Text> : null}
          </Text>
        )}
        {guest ? (
          <Text variant="caption" color="textMuted">
            Ainda não entrou no app
          </Text>
        ) : null}
      </View>
      {vacant ? (
        canManage ? <StatusChip status="invite" onPress={onInvite} /> : <Text variant="caption" color="textMuted">Aberta</Text>
      ) : (
        guest ? null : <StatusChip status={item.status} indicator="icon" onPress={isMe ? onPressStatus : undefined} />
      )}
    </View>
  );
}
