import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { Camera } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useMe, useUpdateProfile } from '@/api';
import { StackHeader } from '@/components/navigation/StackHeader';
import { Avatar, Button, Screen, Text, TextField } from '@/components/ui';
import { useTheme } from '@/theme';
import { Alert } from '@/lib/alert';

export default function EditProfileScreen() {
  const t = useTheme();
  const me = useMe();
  const update = useUpdateProfile();
  const [fullName, setFullName] = useState(me.profile.fullName);
  const [displayName, setDisplayName] = useState(me.profile.displayName);
  const [title, setTitle] = useState(me.profile.title ?? '');
  const [photo, setPhoto] = useState<string | null>(null);

  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert('Fotos bloqueadas', 'Permita o acesso às fotos nas configurações do aparelho.');
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (!res.canceled && res.assets[0]) setPhoto(res.assets[0].uri);
  };

  const save = () => {
    if (fullName.trim().length < 3) return Alert.alert('Nome muito curto', 'Informe seu nome completo.');
    update.mutate(
      { fullName: fullName.trim(), displayName: displayName.trim() || fullName.trim(), title: title.trim() || null, localAvatarUri: photo ?? undefined },
      { onSuccess: () => router.back(), onError: () => Alert.alert('Não foi possível salvar', 'Tente novamente.') },
    );
  };

  return (
    <Screen>
      <StackHeader title="Editar perfil" />
      <Pressable onPress={pickPhoto} accessibilityRole="button" accessibilityLabel="Trocar foto" style={{ alignSelf: 'center', marginBottom: 20 }}>
        <Avatar profile={{ ...me.profile, avatarUrl: photo ?? me.profile.avatarUrl }} size={96} />
        <View style={{ position: 'absolute', right: 0, bottom: 0, width: 34, height: 34, borderRadius: 17, backgroundColor: t.colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: t.colors.background }}>
          <Camera size={16} color="#FFFFFF" strokeWidth={2} />
        </View>
      </Pressable>
      <View style={{ gap: 14 }}>
        <TextField label="Nome completo" value={fullName} onChangeText={setFullName} autoComplete="name" />
        <TextField label="Como aparece no chat" value={displayName} onChangeText={setDisplayName} hint='Ex.: "Pr. André"' />
        <TextField label="Cargo" value={title} onChangeText={setTitle} placeholder="Líder de Louvor" />
        <Text variant="caption" color="textMuted">
          E-mail e senha são gerenciados na tela de login.
        </Text>
        <Button label="Salvar alterações" onPress={save} loading={update.isPending} fullWidth />
      </View>
    </Screen>
  );
}
