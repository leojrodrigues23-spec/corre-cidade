import * as Clipboard from 'expo-clipboard';
import { Link2, UserMinus } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';

import { useMe, useMembers, type MemberWithProfile } from '@/api';
import { Avatar, Button, Sheet, Text } from '@/components/ui';
import { ROLE_META } from '@/lib/roles';
import type { RoleKey } from '@/types/models';
import { useTheme } from '@/theme';
import { Alert } from '@/lib/alert';

type Props = {
  role: RoleKey | null;
  currentMemberId: string | null;
  onClose: () => void;
  onPick: (memberId: string | null) => void;
};

/** Escolhe quem vai tocar uma função. Mostra primeiro quem toca aquele instrumento. */
export function MemberPickerSheet({ role, currentMemberId, onClose, onPick }: Props) {
  const t = useTheme();
  const me = useMe();
  const members = useMembers(me.ministry.id);
  if (!role) return null;
  const meta = ROLE_META[role];
  const all = members.data ?? [];
  const plays = (m: MemberWithProfile) => m.instruments.includes(meta.instrument);
  const sorted = [...all].sort((a, b) => Number(plays(b)) - Number(plays(a)) || a.profile.fullName.localeCompare(b.profile.fullName));

  const copyInvite = async () => {
    await Clipboard.setStringAsync(`Entre no ${me.ministry.name} (${me.ministry.church}) no Louvor Hub com o código ${me.ministry.inviteCode}`);
    Alert.alert('Convite copiado', 'Envie o código para a pessoa entrar no ministério pelo app.');
  };

  return (
    <Sheet visible onClose={onClose} title={`Escalar · ${meta.label}`}>
      <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ gap: 4 }}>
        {sorted.map((m) => {
          const selected = m.profileId === currentMemberId;
          return (
            <Pressable
              key={m.profileId}
              onPress={() => onPick(m.profileId)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 10,
                minHeight: 56,
                borderRadius: t.radii.md,
                backgroundColor: selected ? t.colors.primarySoft : pressed ? t.colors.surfaceMuted : 'transparent',
              })}
            >
              <Avatar profile={m.profile} size={38} />
              <View style={{ flex: 1 }}>
                <Text variant="bodySemibold">{m.profile.fullName}</Text>
                <Text variant="caption" color="textSecondary">
                  {m.instruments.join(' · ') || 'Sem instrumento'}
                </Text>
              </View>
              {plays(m) ? (
                <Text variant="caption" color="primary" weight="bold">
                  {meta.instrument}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        {currentMemberId ? <Button label="Deixar vago" icon={UserMinus} variant="muted" onPress={() => onPick(null)} style={{ flex: 1 }} /> : null}
        <Button label="Copiar convite" icon={Link2} variant="soft" onPress={copyInvite} style={{ flex: 1 }} />
      </View>
    </Sheet>
  );
}
