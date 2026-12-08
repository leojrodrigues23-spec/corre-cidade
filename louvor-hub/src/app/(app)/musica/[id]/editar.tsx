import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { useMe, useSaveSong, useSong } from '@/api';
import { SongEditor } from '@/components/song/SongEditor';
import { ErrorState, SkeletonList } from '@/components/ui';
import { useTheme } from '@/theme';
import { Alert } from '@/lib/alert';

export default function EditSongScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const me = useMe();
  const song = useSong(id);
  const save = useSaveSong(me.ministry.id);

  if (song.isError) return <ErrorState onRetry={() => song.refetch()} />;
  if (!song.data)
    return (
      <View style={{ flex: 1, padding: 20, paddingTop: 80, backgroundColor: t.colors.background }}>
        <SkeletonList count={4} />
      </View>
    );

  return (
    <SongEditor
      title="Editar cifra"
      initial={song.data}
      saving={save.isPending}
      onSave={(input) =>
        save.mutate(
          { id, input },
          {
            onSuccess: () => router.back(),
            onError: () => Alert.alert('Não foi possível salvar', 'Verifique sua conexão e tente novamente.'),
          },
        )
      }
    />
  );
}
