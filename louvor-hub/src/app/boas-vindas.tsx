import { useQueryClient } from '@tanstack/react-query';
import { Church, LogIn, LogOut } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api, qk } from '@/api';
import { AuthHero } from '@/components/brand/AuthHero';
import { Button, Card, SectionHeader, Text, TextField } from '@/components/ui';
import { useTheme } from '@/theme';

/** Primeiro acesso: criar o ministério da igreja ou entrar com o código do líder. */
export default function WelcomeScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [code, setCode] = useState('');
  const [church, setChurch] = useState('');
  const [shortName, setShortName] = useState('');
  const [busy, setBusy] = useState<'join' | 'create' | null>(null);

  const run = async (kind: 'join' | 'create', fn: () => Promise<unknown>) => {
    setBusy(kind);
    try {
      await fn();
      await qc.invalidateQueries({ queryKey: qk.session });
    } catch (e) {
      Alert.alert(kind === 'join' ? 'Não foi possível entrar' : 'Não foi possível criar', e instanceof Error ? e.message : 'Tente novamente.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
        <AuthHero title="Quase lá!" subtitle="Entre no ministério da sua igreja ou crie um novo." />
        <View style={{ padding: t.spacing.screen, gap: 12 }}>
          <SectionHeader variant="overline" title="Tenho um código de convite" style={{ marginLeft: 4 }} />
          <Card style={{ gap: 12 }}>
            <TextField value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder="Ex.: NOVAVIDA-7K2" autoCapitalize="characters" autoCorrect={false} accessibilityLabel="Código de convite" />
            <Button label="Entrar no ministério" icon={LogIn} disabled={code.trim().length < 4} loading={busy === 'join'} onPress={() => run('join', () => api.joinMinistry(code))} />
          </Card>

          <SectionHeader variant="overline" title="Sou líder e quero criar" style={{ marginLeft: 4, marginTop: 10 }} />
          <Card style={{ gap: 12 }}>
            <TextField label="Nome da igreja" value={church} onChangeText={setChurch} placeholder="IB Nova Vida" />
            <TextField label="Nome curto" value={shortName} onChangeText={setShortName} placeholder="Nova Vida" hint="Aparece no app e no código de convite." />
            <Button
              label="Criar ministério"
              icon={Church}
              variant="dark"
              disabled={church.trim().length < 2 || shortName.trim().length < 1}
              loading={busy === 'create'}
              onPress={() => run('create', () => api.createMinistry(church, shortName))}
            />
            <Text variant="caption" color="textMuted">
              Você vira administrador e pode convidar a equipe com um código.
            </Text>
          </Card>

          <Button label="Sair da conta" icon={LogOut} variant="muted" onPress={() => api.signOut()} style={{ marginTop: 10 }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
