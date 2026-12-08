import { Music } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Card, IconTile, KeyBadge, Text } from '@/components/ui';
import type { Song } from '@/types/models';
import type { AccentName } from '@/theme';

const ACCENTS: AccentName[] = ['purple', 'blue', 'pink', 'cyan', 'amber', 'green'];
export const songAccent = (id: string): AccentName => {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return ACCENTS[h % ACCENTS.length];
};

type Props = { song: Song; onPress?: () => void; right?: ReactNode; keyOverride?: string };

/** Card de música: ícone colorido, título, "artista • categoria" e badge de tom. */
export function SongCard({ song, onPress, right, keyOverride }: Props) {
  return (
    <Card
      padding={12}
      onPress={onPress}
      accessibilityLabel={`${song.title}, ${song.artist}, ${song.category}, tom ${keyOverride ?? song.key}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}
    >
      <IconTile icon={Music} accent={songAccent(song.id)} size={46} iconSize={22} radius={14} />
      <View style={{ flex: 1 }}>
        <Text variant="title" numberOfLines={1}>
          {song.title}
        </Text>
        <Text variant="subtitle" color="textSecondary" numberOfLines={1}>
          {song.artist}
          <Text variant="subtitle" color="textMuted">
            {'  •  '}
            {song.category}
          </Text>
        </Text>
      </View>
      {right ?? <KeyBadge value={keyOverride ?? song.key} />}
    </Card>
  );
}
