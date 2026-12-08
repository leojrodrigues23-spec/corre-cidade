import * as Clipboard from 'expo-clipboard';
import { Copy, Share2 } from 'lucide-react-native';
import { Share, View } from 'react-native';

import { useMe } from '@/api';
import { StackHeader } from '@/components/navigation/StackHeader';
import { Button, HeroCard, Screen, Text } from '@/components/ui';
import { inviteLink } from '@/lib/links';
import { Alert } from '@/lib/alert';

export default function InviteScreen() {
  const me = useMe();
  const code = me.ministry.inviteCode;
  const message = `Você foi convidado(a) para o ${me.ministry.name} da ${me.ministry.church} no Louvor Hub!\n\nAbra o app e use o código ${code}\nou toque: ${inviteLink(code)}`;
  return (
    <Screen>
      <StackHeader title="Convidar membros" />
      <HeroCard>
        <Text variant="overline" color="#DDD6FE">
          CÓDIGO DO MINISTÉRIO
        </Text>
        <Text style={{ fontFamily: 'Inter_800ExtraBold', fontSize: 30, letterSpacing: 2, marginTop: 8 }} color="#FFFFFF" selectable>
          {code}
        </Text>
        <Text variant="subtitle" color="rgba(255,255,255,0.75)" style={{ marginTop: 6 }}>
          Quem entrar com este código vira membro de {me.ministry.church}. Líderes podem mudar o papel depois.
        </Text>
      </HeroCard>
      <View style={{ gap: 10, marginTop: 18 }}>
        <Button label="Compartilhar convite" icon={Share2} onPress={() => Share.share({ message })} fullWidth />
        <Button
          label="Copiar código"
          icon={Copy}
          variant="soft"
          fullWidth
          onPress={async () => {
            await Clipboard.setStringAsync(code);
            Alert.alert('Código copiado');
          }}
        />
      </View>
    </Screen>
  );
}
