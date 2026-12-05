import { router } from 'expo-router';
import { GripVertical, Trash2 } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import type { SetlistItem as Item } from '@/api';
import { Card, KeyBadge, Text } from '@/components/ui';
import { useTheme } from '@/theme';

type Props = {
  item: Item;
  index: number;
  canEdit: boolean;
  editing: boolean;
  isActive?: boolean;
  drag?: () => void;
  onRemove?: () => void;
};

/** Linha do setlist: alça de arrastar, número, título + tag, artista e tom. */
export function SetlistItem({ item, index, canEdit, editing, isActive, drag, onRemove }: Props) {
  const t = useTheme();
  return (
    <Card
      padding={12}
      onPress={editing ? undefined : () => router.push({ pathname: '/musica/[id]', params: { id: item.songId, rs: item.id, tom: item.key, ensaio: item.rehearsalId } })}
      onLongPress={canEdit ? drag : undefined}
      accessibilityLabel={`${index + 1}. ${item.song.title}, ${item.song.artist}, tom ${item.key}`}
      style={[
        { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
        isActive && { ...t.shadows.raised, transform: [{ scale: 1.02 }] },
      ]}
    >
      {canEdit ? (
        <Pressable
          onPressIn={editing ? drag : undefined}
          onLongPress={drag}
          delayLongPress={150}
          hitSlop={10}
          accessibilityLabel="Arrastar para reordenar"
          accessibilityRole="adjustable"
          style={{ width: 20, alignItems: 'center', justifyContent: 'center', minHeight: 44 }}
        >
          <GripVertical size={18} color={editing ? t.colors.primary : t.colors.textMuted} strokeWidth={1.8} />
        </Pressable>
      ) : null}
      <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: t.colors.dark, alignItems: 'center', justifyContent: 'center' }}>
        <Text variant="bodySemibold" weight="bold" color="onDark" style={{ fontSize: 14 }}>
          {index + 1}
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text variant="title" numberOfLines={1} style={{ flexShrink: 1 }}>
            {item.song.title}
          </Text>
          {item.tag ? (
            <View style={{ backgroundColor: t.colors.primarySoft, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, flexShrink: 0 }}>
              <Text style={{ fontFamily: t.fonts.bold, fontSize: 10.5 }} color="primary">
                {item.tag}
              </Text>
            </View>
          ) : null}
        </View>
        <Text variant="subtitle" color="textSecondary" numberOfLines={1}>
          {item.song.artist}
        </Text>
      </View>
      {editing && onRemove ? (
        <Pressable onPress={onRemove} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Remover ${item.song.title}`} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Trash2 size={18} color={t.colors.danger} strokeWidth={1.9} />
        </Pressable>
      ) : (
        <KeyBadge value={item.key} />
      )}
    </Card>
  );
}
