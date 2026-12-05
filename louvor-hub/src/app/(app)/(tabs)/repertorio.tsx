import { router } from 'expo-router';
import { Music, SlidersHorizontal } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMe, useSongs } from '@/api';
import { SearchField } from '@/components/song/SearchField';
import { SongCard } from '@/components/song/SongCard';
import { Chip, EmptyState, ErrorState, FAB, IconButton, ListGroup, ListRow, SectionHeader, Sheet, SkeletonList, Text } from '@/components/ui';
import { plural } from '@/lib/format';
import { canManage } from '@/lib/roles';
import { filterSongs, type SongSort } from '@/lib/songs';
import { useNow } from '@/lib/useNow';
import { useTheme } from '@/theme';

const CATEGORIES = ['Todas', 'Adoração', 'Celebração', 'Natal', 'Ministração', 'Ceia'];
const SORT_LABEL: Record<SongSort, string> = { az: 'A–Z', played: 'Mais tocadas', recent: 'Atualizadas' };

export default function RepertoireScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const me = useMe();
  const songs = useSongs(me.ministry.id);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Todas');
  const [sort, setSort] = useState<SongSort>('az');
  const [sortOpen, setSortOpen] = useState(false);

  const now = useNow();
  const all = useMemo(() => songs.data ?? [], [songs.data]);
  const list = useMemo(() => filterSongs(all, query, category === 'Todas' ? null : category, sort), [all, query, category, sort]);
  const updated = all.filter((s) => now - new Date(s.updatedAt).getTime() < 30 * 86_400_000).length;

  const header = (
    <View style={{ paddingTop: insets.top + 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
        <View>
          <Text variant="display" accessibilityRole="header">
            Repertório
          </Text>
          <Text variant="subtitle" color="textSecondary">
            {songs.isLoading ? 'Carregando…' : `${plural(all.length, 'música')} · ${plural(updated, 'cifra atualizada', 'cifras atualizadas')}`}
          </Text>
        </View>
        <IconButton icon={SlidersHorizontal} accessibilityLabel="Ordenar" onPress={() => setSortOpen(true)} />
      </View>
      <SearchField value={query} onChangeText={setQuery} placeholder="Buscar música, artista ou tom..." />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -t.spacing.screen, marginTop: 14 }} contentContainerStyle={{ gap: 8, paddingHorizontal: t.spacing.screen, paddingVertical: 4 }}>
        {CATEGORIES.map((c) => (
          <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
        ))}
      </ScrollView>
      <SectionHeader
        variant="overline"
        title={SORT_LABEL[sort]}
        actionLabel={sort === 'played' ? 'A–Z' : 'Mais tocadas'}
        onAction={() => setSort(sort === 'played' ? 'az' : 'played')}
        style={{ marginTop: 6, marginBottom: 2 }}
      />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <FlatList
        data={songs.isLoading || songs.isError ? [] : list}
        keyExtractor={(s) => s.id}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingHorizontal: t.spacing.screen, paddingBottom: 100 }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={songs.isRefetching} onRefresh={() => void songs.refetch()} tintColor={t.colors.primary} />}
        renderItem={({ item }) => <SongCard song={item} onPress={() => router.push(`/musica/${item.id}`)} />}
        ListEmptyComponent={
          songs.isLoading ? (
            <SkeletonList count={6} />
          ) : songs.isError ? (
            <ErrorState onRetry={() => songs.refetch()} />
          ) : (
            <EmptyState
              icon={Music}
              title={query || category !== 'Todas' ? 'Nenhuma música encontrada' : 'Repertório vazio'}
              message={query ? `Nada para "${query}". Tente o nome do artista ou um tom, como "G".` : canManage(me.role) ? 'Cadastre a primeira música do ministério.' : undefined}
              actionLabel={!query && canManage(me.role) ? 'Nova música' : undefined}
              onAction={() => router.push('/musica/nova')}
            />
          )
        }
      />
      {canManage(me.role) ? <FAB accessibilityLabel="Nova música" onPress={() => router.push('/musica/nova')} /> : null}

      <Sheet visible={sortOpen} onClose={() => setSortOpen(false)} title="Ordenar por">
        <ListGroup>
          {(Object.keys(SORT_LABEL) as SongSort[]).map((k) => (
            <ListRow
              key={k}
              title={SORT_LABEL[k]}
              value={sort === k ? 'Selecionado' : undefined}
              onPress={() => {
                setSort(k);
                setSortOpen(false);
              }}
            />
          ))}
        </ListGroup>
      </Sheet>
    </View>
  );
}
