import { Stack } from 'expo-router';

import { useAppNotifications } from '@/hooks/useAppNotifications';
import { useTheme } from '@/theme';

/** Área logada: abas + telas empilhadas. */
export default function AppLayout() {
  const t = useTheme();
  useAppNotifications();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.colors.background } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="ensaio/[id]/adicionar" options={{ presentation: 'modal' }} />
      <Stack.Screen name="ensaio/novo" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
