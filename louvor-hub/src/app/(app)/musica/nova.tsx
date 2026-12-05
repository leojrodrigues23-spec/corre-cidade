import { router } from 'expo-router';
import { Alert } from 'react-native';

import { useMe, useSaveSong } from '@/api';
import { SongEditor } from '@/components/song/SongEditor';

export default function NewSongScreen() {
  const me = useMe();
  const save = useSaveSong(me.ministry.id);
  return (
    <SongEditor
      title="Nova música"
      saving={save.isPending}
      onSave={(input) =>
        save.mutate(
          { id: null, input },
          {
            onSuccess: (song) => router.replace(`/musica/${song.id}`),
            onError: () => Alert.alert('Não foi possível salvar', 'Verifique sua conexão e tente novamente.'),
          },
        )
      }
    />
  );
}
