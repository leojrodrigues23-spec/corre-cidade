import { router } from 'expo-router';
import { Lightbulb, Sparkles } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { useAppUpdates } from '@/api';
import { StackHeader } from '@/components/navigation/StackHeader';
import { Button, Card, EmptyState, IconTile, Screen, Text } from '@/components/ui';
import { formatTimeAgo } from '@/lib/format';
import { useNow } from '@/lib/useNow';
import { usePreferences } from '@/store/preferences';
import { useTheme } from '@/theme';

/** Perfil → Novidades do app: o que entrou recentemente (inclui ideias da comunidade). */
export default function UpdatesScreen() {
  const t = useTheme();
  const now = useNow();
  const updates = useAppUpdates();
  const lastSeen = usePreferences((s) => s.lastSeenUpdateAt);
  const setLastSeen = usePreferences((s) => s.setLastSeenUpdateAt);
  // O que já tinha sido visto antes de abrir a tela (para os selos NOVO continuarem visíveis)
  const [seenBefore] = useState(lastSeen);
  const items = updates.data ?? [];
  const latest = items[0]?.createdAt;

  // Ao abrir, marca tudo como visto (o selo "Novo" some do Perfil)
  useEffect(() => {
    if (latest && latest !== lastSeen) setLastSeen(latest);
  }, [latest, lastSeen, setLastSeen]);

  return (
    <Screen>
      <StackHeader title="Novidades do app" />
      {!items.length ? (
        <EmptyState icon={Sparkles} title={updates.isLoading ? 'Carregando…' : 'Nada novo por enquanto'} message="As novidades do Louvor Hub aparecem aqui." />
      ) : (
        <View style={{ gap: 10 }}>
          {items.map((u) => {
            const isNew = !seenBefore || u.createdAt > seenBefore;
            return (
              <Card key={u.id} padding={14} style={{ flexDirection: 'row', gap: 12 }}>
                <IconTile icon={u.fromSuggestion ? Lightbulb : Sparkles} accent={u.fromSuggestion ? 'amber' : 'purple'} size={40} />
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <Text variant="bodySemibold" weight="bold">
                      {u.title}
                    </Text>
                    {isNew ? (
                      <View style={{ paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, backgroundColor: t.colors.primary }}>
                        <Text variant="caption" weight="bold" color="#FFFFFF" style={{ fontSize: 11 }}>
                          NOVO
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text variant="caption" color="textSecondary">
                    {u.body}
                  </Text>
                  <Text variant="caption" color="textMuted">
                    {u.fromSuggestion ? 'Ideia sugerida por um usuário · ' : ''}
                    {formatTimeAgo(u.createdAt, now)}
                  </Text>
                </View>
              </Card>
            );
          })}
        </View>
      )}
      <Button label="Tenho uma ideia" icon={Lightbulb} variant="soft" fullWidth style={{ marginTop: 20 }} onPress={() => router.push('/configuracoes/sugestoes')} />
    </Screen>
  );
}
