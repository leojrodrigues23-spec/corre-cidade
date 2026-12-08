import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Sidebar } from '@/components/navigation/Sidebar';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { CONTENT_MAX_WIDTH } from '@/lib/layout';

import { useAppNotifications } from '@/hooks/useAppNotifications';
import { usePreferences } from '@/store/preferences';
import { useTheme } from '@/theme';

/** Espera as preferências salvas carregarem (para não reabrir a apresentação). */
function usePreferencesReady() {
  const [ready, setReady] = useState(() => usePreferences.persist.hasHydrated());
  useEffect(() => {
    if (ready) return;
    return usePreferences.persist.onFinishHydration(() => setReady(true));
  }, [ready]);
  return ready;
}

/** Área logada: abas + telas empilhadas. */
export default function AppLayout() {
  const t = useTheme();
  useAppNotifications();
  const prefsReady = usePreferencesReady();
  const seenIntro = usePreferences((s) => s.seenIntro);
  const desktop = useIsDesktop();

  // Primeiro acesso: mostra a apresentação uma vez
  useEffect(() => {
    if (!prefsReady || seenIntro) return;
    const id = setTimeout(() => router.push('/apresentacao'), 300);
    return () => clearTimeout(id);
  }, [prefsReady, seenIntro]);

  const stack = (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.colors.background } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="ensaio/[id]/adicionar" options={{ presentation: 'modal' }} />
      <Stack.Screen name="ensaio/novo" options={{ presentation: 'modal' }} />
      <Stack.Screen name="apresentacao" options={{ presentation: 'fullScreenModal', animation: 'fade', gestureEnabled: false }} />
    </Stack>
  );
  if (!desktop) return stack;

  // Computador: menu lateral fixo + conteúdo centralizado e largo
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: t.colors.background }}>
      <Sidebar />
      <View style={{ flex: 1, alignItems: 'center' }}>
        <View style={{ flex: 1, width: '100%', maxWidth: CONTENT_MAX_WIDTH }}>{stack}</View>
      </View>
    </View>
  );
}
