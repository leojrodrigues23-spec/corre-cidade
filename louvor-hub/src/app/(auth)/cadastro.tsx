import { router } from 'expo-router';
import { MailCheck } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { signUp } from '@/api/auth';
import { AuthHero } from '@/components/brand/AuthHero';
import { InviteNotice } from '@/components/brand/InviteNotice';
import { GoogleButton, OrDivider } from '@/components/brand/GoogleButton';
import { Button, Card, EmptyState, Text, TextField, KeyboardAware } from '@/components/ui';
import { useTheme } from '@/theme';

export default function SignUpScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);

  const submit = async () => {
    setError(null);
    if (name.trim().length < 3) return setError('Digite seu nome completo.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Digite um e-mail válido.');
    if (password.length < 6) return setError('A senha precisa ter pelo menos 6 caracteres.');
    setLoading(true);
    try {
      const { needsConfirmation } = await signUp(name, email, password);
      if (needsConfirmation) setConfirm(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível criar a conta.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAware style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
        <AuthHero title="Criar conta" subtitle="Depois você cria o ministério da sua igreja ou entra com o código do líder." />
        <View style={{ padding: t.spacing.screen, gap: 16 }}>
          <InviteNotice />
          {confirm ? (
            <Card>
              <EmptyState icon={MailCheck} title="Confirme seu e-mail" message={`Enviamos um link para ${email.trim()}. Depois de confirmar, volte e entre.`} actionLabel="Voltar para o login" onAction={() => router.replace('/')} />
            </Card>
          ) : (
            <Card style={{ gap: 14 }}>
              <GoogleButton onError={setError} />
              <OrDivider />
              <TextField label="Nome completo" value={name} onChangeText={setName} placeholder="Marcos Silva" autoComplete="name" textContentType="name" />
              <TextField label="E-mail" value={email} onChangeText={setEmail} placeholder="voce@igreja.com" autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
              <TextField label="Senha" value={password} onChangeText={setPassword} placeholder="mínimo 6 caracteres" secureTextEntry autoComplete="new-password" textContentType="newPassword" />
              {error ? (
                <Text variant="caption" color="danger" accessibilityLiveRegion="polite">
                  {error}
                </Text>
              ) : null}
              <Button label="Criar conta" onPress={submit} loading={loading} fullWidth />
              <Button label="Já tenho conta" variant="muted" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} fullWidth />
            </Card>
          )}
        </View>
      </ScrollView>
    </KeyboardAware>
  );
}
