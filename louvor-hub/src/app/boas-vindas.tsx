import { useQueryClient } from '@tanstack/react-query';
import { Church, Hourglass, LogIn, LogOut, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api, qk, useMyJoinRequests } from '@/api';
import { AuthHero } from '@/components/brand/AuthHero';
import { Button, Card, IconTile, SectionHeader, Text, TextField, KeyboardAware } from '@/components/ui';
import { useTheme } from '@/theme';
import { Alert } from '@/lib/alert';

/** Primeiro acesso: criar o ministério da igreja ou entrar com o código do líder. */
export default function WelcomeScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [code, setCode] = useState('');
  const [church, setChurch] = useState('');
  const [shortName, setShortName] = useState('');
  const [busy, setBusy] = useState<'join' | 'create' | null>(null);
  const pending = useMyJoinRequests();
  const waiting = pending.data ?? [];

  // Enquanto espera a aprovação, confere de tempos em tempos se já entrou
  useEffect(() => {
    if (!waiting.length) return;
    const id = setInterval(() => qc.invalidateQueries({ queryKey: qk.session }), 15_000);
    return () => clearInterval(id);
  }, [waiting.length, qc]);

  const run = async (kind: 'join' | 'create', fn: () => Promise<unknown>) => {
    setBusy(kind);
    try {
      const r = await fn();
      await Promise.all([qc.invalidateQueries({ queryKey: qk.session }), qc.invalidateQueries({ queryKey: qk.myJoinRequests })]);
      if (r && typeof r === 'object' && 'status' in r && r.status === 'pending') setCode('');
    } catch (e) {
      Alert.alert(kind === 'join' ? 'Não foi possível entrar' : 'Não foi possível criar', e instanceof Error ? e.message : 'Tente novamente.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <KeyboardAware style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
        <AuthHero title="Quase lá!" subtitle={waiting.length ? "Seu pedido foi enviado para o líder da equipe." : "Entre no ministério da sua igreja ou crie um novo."} />
        <View style={{ padding: t.spacing.screen, gap: 12 }}>
          {waiting.map((w) => (
            <Card key={w.ministryId} style={{ gap: 12 }}>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <IconTile icon={Hourglass} accent="amber" size={44} />
                <View style={{ flex: 1 }}>
                  <Text variant="bodySemibold" weight="bold">
                    Aguardando aprovação
                  </Text>
                  <Text variant="caption" color="textSecondary">
                    {w.name} · {w.church}
                  </Text>
                </View>
              </View>
              <Text variant="caption" color="textSecondary">
                O líder já recebeu seu pedido. Assim que ele aceitar, você entra automaticamente — pode deixar esta tela aberta ou voltar depois.
              </Text>
              <Button
                label="Cancelar pedido"
                icon={X}
                variant="muted"
                onPress={async () => {
                  await api.cancelJoinRequest(w.ministryId).catch(() => {});
                  qc.invalidateQueries({ queryKey: qk.myJoinRequests });
                }}
              />
            </Card>
          ))}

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
    </KeyboardAware>
  );
}
