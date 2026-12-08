import { router, useLocalSearchParams } from 'expo-router';
import { Check, Plus, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAddToSetlist, useMe, useSetlist, useSongs } from '@/api';
import { SearchField } from '@/components/song/SearchField';
import { SongCard } from '@/components/song/SongCard';
import { Button, Chip, EmptyState, IconButton, Sheet, SkeletonList, Text } from '@/components/ui';
import { allKeys, isMinorKey } from '@/lib/chords/transpose';
import { filterSongs } from '@/lib/songs';
import type { Song } from '@/types/models';
import { useTheme } from '@/theme';
import { Alert } from '@/lib/alert';

const TAGS = ['Abertura', 'Nova', 'Ministração', 'Ofertório', 'Ceia', 'Encerramento'];

export default function AddSongModal() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const me = useMe();
  const songs = useSongs(me.ministry.id);
  const setlist = useSetlist(id);
  const add = useAddToSetlist(id);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Song | null>(null);
  const [key, setKey] = useState('G');
  const [tag, setTag] = useState<string | null>(null);

  const inSetlist = new Set((setlist.data ?? []).map((i) => i.songId));
  const list = useMemo(() => filterSongs(songs.data ?? [], query, null, 'az'), [songs.data, query]);

  const pick = (s: Song) => {
    setPicked(s);
    setKey(s.key);
    setTag(null);
  };

  const confirm = () => {
    if (!picked) return;
    add.mutate(
      { songId: picked.id, key, tag },
      {
        onSuccess: () => {
          setPicked(null);
          router.back();
        },
        onError: (e) => Alert.alert('Não foi possível adicionar', e instanceof Error ? e.message : 'Tente novamente.'),
      },
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background, paddingTop: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: t.spacing.screen, marginBottom: 14 }}>
        <Text variant="h2" style={{ flex: 1 }} accessibilityRole="header">
          Adicionar música
        </Text>
        <IconButton icon={X} variant="muted" accessibilityLabel="Fechar" onPress={() => router.back()} />
      </View>
      <View style={{ paddingHorizontal: t.spacing.screen, marginBottom: 12 }}>
        <SearchField value={query} onChangeText={setQuery} placeholder="Buscar no repertório..." autoFocus />
      </View>
      <FlatList
        data={list}
        keyExtractor={(s) => s.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: t.spacing.screen, paddingBottom: insets.bottom + 24, gap: 10 }}
        ListEmptyComponent={songs.isLoading ? <SkeletonList count={5} /> : <EmptyState title="Nenhuma música encontrada" message="Cadastre a música no Repertório primeiro." />}
        renderItem={({ item }) => {
          const already = inSetlist.has(item.id);
          return (
            <SongCard
              song={item}
              onPress={already ? undefined : () => pick(item)}
              right={
                already ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Check size={16} color={t.colors.success} strokeWidth={2.4} />
                    <Text variant="caption" color="success" weight="semibold">
                      No setlist
                    </Text>
                  </View>
                ) : (
                  <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: t.colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                    <Plus size={20} color={t.colors.primary} strokeWidth={2.4} />
                  </View>
                )
              }
            />
          );
        }}
      />

      <Sheet visible={!!picked} onClose={() => setPicked(null)} title={picked?.title}>
        <Text variant="caption" weight="semibold" color="textSecondary" style={{ marginBottom: 8 }}>
          Tom neste ensaio
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
          {allKeys(picked ? isMinorKey(picked.key) : false).map((k) => (
            <Chip key={k} label={k} selected={key === k} onPress={() => setKey(k)} />
          ))}
        </View>
        <Text variant="caption" weight="semibold" color="textSecondary" style={{ marginBottom: 8 }}>
          Marcação (opcional)
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 20 }}>
          {TAGS.map((tg) => (
            <Chip key={tg} label={tg} selected={tag === tg} onPress={() => setTag(tag === tg ? null : tg)} />
          ))}
        </View>
        <Button label="Adicionar ao setlist" icon={Plus} onPress={confirm} loading={add.isPending} fullWidth />
      </Sheet>
    </View>
  );
}
