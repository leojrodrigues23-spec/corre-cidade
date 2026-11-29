import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { completeAuthFromUrl } from '@/api/auth';
import { EmptyState, Text } from '@/components/ui';
import { USE_SUPABASE } from '@/lib/env';
import { useTheme } from '@/theme';

/** Destino do link mágico / confirmação de e-mail. */
export default function AuthCallback() {
  const t = useTheme();
  const params = useLocalSearchParams<{ code?: string; error_description?: string }>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!USE_SUPABASE) {
      router.replace('/');
      return;
    }
    completeAuthFromUrl(params)
      .then(() => router.replace('/'))
      .catch((e) => setError(e instanceof Error ? e.message : 'Link inválido ou expirado.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.code, params.error_description]);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: t.colors.background }}>
      {error ? (
        <EmptyState title="Não foi possível entrar" message={error} actionLabel="Voltar" onAction={() => router.replace('/')} />
      ) : (
        <>
          <ActivityIndicator color={t.colors.primary} size="large" />
          <Text variant="body" color="textSecondary" style={{ marginTop: 12 }}>
            Entrando…
          </Text>
        </>
      )}
    </View>
  );
}
