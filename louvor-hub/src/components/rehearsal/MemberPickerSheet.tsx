import { Trash2, UserMinus } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';

import { useMe, useMembers, usePendingMembers, type RosterItem } from '@/api';
import { Avatar, Button, Sheet, Text } from '@/components/ui';
import { canManage, ROLE_META } from '@/lib/roles';
import { guestProfile, type Profile, type SlotAssignee } from '@/types/models';
import { useTheme } from '@/theme';

type Props = {
  /** Vaga sendo editada; null fecha. */
  slot: RosterItem | null;
  onClose: () => void;
  onPick: (who: SlotAssignee) => void;
  onRemoveSlot?: () => void;
};

type Option = { key: string; who: Exclude<SlotAssignee, null>; profile: Profile; instruments: string[]; subtitle: string; guest: boolean };

/** Escolhe quem vai ocupar uma vaga. Mostra primeiro quem toca aquele instrumento; inclui quem ainda não entrou no app. */
export function MemberPickerSheet({ slot, onClose, onPick, onRemoveSlot }: Props) {
  const t = useTheme();
  const me = useMe();
  const members = useMembers(me.ministry.id);
  const pending = usePendingMembers(me.ministry.id, canManage(me.role));
  if (!slot) return null;
  const meta = ROLE_META[slot.role];

  const options: Option[] = [
    ...(members.data ?? []).map((m) => ({
      key: m.profileId,
      who: { kind: 'member', id: m.profileId } as const,
      profile: m.profile,
      instruments: m.instruments,
      subtitle: [m.profile.title, m.instruments.join(' · ')].filter(Boolean).join(' · ') || 'Sem instrumento',
      guest: false,
    })),
    ...(pending.data ?? []).map((p) => ({
      key: `guest:${p.id}`,
      who: { kind: 'pending', id: p.id } as const,
      profile: guestProfile(p.id, p.name),
      instruments: p.instruments,
      subtitle: `${p.title ?? p.instruments.join(' · ')}${p.title || p.instruments.length ? ' · ' : ''}ainda não entrou no app`,
      guest: true,
    })),
  ];
  const plays = (o: Option) => o.instruments.includes(meta.instrument);
  const sorted = options.sort((a, b) => Number(plays(b)) - Number(plays(a)) || a.profile.fullName.localeCompare(b.profile.fullName));
  const currentKey = slot.pendingMemberId ? `guest:${slot.pendingMemberId}` : slot.memberId;
  const filled = !!currentKey;

  return (
    <Sheet visible onClose={onClose} title={`Escalar · ${meta.label}`}>
      <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ gap: 4 }}>
        {sorted.map((o) => {
          const selected = o.key === currentKey;
          return (
            <Pressable
              key={o.key}
              onPress={() => onPick(o.who)}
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
              <View style={{ opacity: o.guest ? 0.7 : 1 }}>
                <Avatar profile={o.profile} size={38} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="bodySemibold">{o.profile.fullName}</Text>
                <Text variant="caption" color="textSecondary" numberOfLines={1}>
                  {o.subtitle}
                </Text>
              </View>
              {plays(o) ? (
                <Text variant="caption" color="primary" weight="bold">
                  {meta.instrument}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        {filled ? <Button label="Deixar vago" icon={UserMinus} variant="muted" onPress={() => onPick(null)} style={{ flex: 1 }} /> : null}
        {onRemoveSlot ? <Button label="Remover vaga" icon={Trash2} variant="danger" onPress={onRemoveSlot} style={{ flex: 1 }} /> : null}
      </View>
    </Sheet>
  );
}
