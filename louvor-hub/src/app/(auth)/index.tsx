import { Link } from 'expo-router';
import { KeyRound, Mail, MailCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { sendMagicLink, sendPasswordReset, signInWithPassword } from '@/api/auth';
import { AuthHero } from '@/components/brand/AuthHero';
import { Button, Card, EmptyState, SegmentedTabs, Text, TextField } from '@/components/ui';
import { useTheme } from '@/theme';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignInScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'password' | 'magic'>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (!EMAIL_RE.test(email.trim())) return setError('Digite um e-mail válido.');
    if (mode === 'password' && password.length < 6) return setError('A senha precisa ter pelo menos 6 caracteres.');
    setLoading(true);
    try {
      if (mode === 'password') await signInWithPassword(email, password);
      else {
        await sendMagicLink(email);
        setSentTo(email.trim());
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível entrar.');
    } finally {
      setLoading(false);
    }
  };

  const forgot = async () => {
    if (!EMAIL_RE.test(email.trim())) return setError('Digite seu e-mail acima para recuperar a senha.');
    try {
      await sendPasswordReset(email);
      Alert.alert('E-mail enviado', 'Abra o link no celular para entrar e depois troque a senha no perfil.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível enviar o e-mail.');
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
        <AuthHero title="Bem-vindo(a)!" subtitle="Ensaios, escala, cifras e o chat da sua equipe de louvor num só lugar." />
        <View style={{ padding: t.spacing.screen, gap: 16, marginTop: -6 }}>
          {sentTo ? (
            <Card>
              <EmptyState
                icon={MailCheck}
                title="Confira seu e-mail"
                message={`Enviamos um link de acesso para ${sentTo}. Abra-o neste celular para entrar.`}
                actionLabel="Usar outro e-mail"
                onAction={() => setSentTo(null)}
              />
            </Card>
          ) : (
            <Card style={{ gap: 14 }}>
              <SegmentedTabs
                variant="light"
                value={mode}
                onChange={(m) => {
                  setMode(m);
                  setError(null);
                }}
                tabs={[
                  { key: 'password', label: 'E-mail e senha', icon: KeyRound },
                  { key: 'magic', label: 'Link mágico', icon: Mail },
                ]}
              />
              <TextField label="E-mail" value={email} onChangeText={setEmail} placeholder="voce@igreja.com" autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" />
              {mode === 'password' ? (
                <TextField label="Senha" value={password} onChangeText={setPassword} placeholder="••••••" secureTextEntry autoComplete="password" textContentType="password" onSubmitEditing={submit} />
              ) : (
                <Text variant="subtitle" color="textSecondary">
                  Você recebe um link por e-mail e entra sem senha.
                </Text>
              )}
              {error ? (
                <Text variant="caption" color="danger" accessibilityLiveRegion="polite">
                  {error}
                </Text>
              ) : null}
              <Button label={mode === 'password' ? 'Entrar' : 'Enviar link'} onPress={submit} loading={loading} fullWidth />
              {mode === 'password' ? (
                <Pressable onPress={forgot} accessibilityRole="button" style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center' }}>
                  <Text variant="bodySemibold" color="primary">
                    Esqueci minha senha
                  </Text>
                </Pressable>
              ) : null}
            </Card>
          )}
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
            <Text variant="body" color="textSecondary">
              Ainda não tem conta?
            </Text>
            <Link href="/cadastro" asChild>
              <Pressable accessibilityRole="link" style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text variant="bodySemibold" color="primary">
                  Criar conta
                </Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
