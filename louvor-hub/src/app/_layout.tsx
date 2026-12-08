import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/inter';
import { MutationCache, QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useSession } from '@/api';
import { UpdateBanner } from '@/components/UpdateBanner';
import { WebFrame } from '@/components/WebFrame';
import { ErrorState } from '@/components/ui';
import { useClaimInvitesByEmail, usePendingInvite } from '@/hooks/usePendingInvite';
import { startAuthListener, useAuth } from '@/store/auth';
import { useTheme } from '@/theme';
import { Alert } from '@/lib/alert';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const t = useTheme();
  const qc = useQueryClient();
  const auth = useAuth();
  const signedIn = auth.status === 'signed_in';
  const session = useSession(signedIn);
  usePendingInvite(signedIn);
  useClaimInvitesByEmail(signedIn);
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold });

  // Ao trocar de usuário (login/logout), descarta os dados em cache
  useEffect(() => startAuthListener(() => qc.clear()), [qc]);

  const ready = fontsLoaded && auth.status !== 'loading' && (!signedIn || !session.isLoading);
  const hasMinistry = signedIn && !!session.data;
  const needsOnboarding = signedIn && session.isSuccess && !session.data;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  const navTheme = useMemo(() => {
    const base = t.scheme === 'dark' ? DarkTheme : DefaultTheme;
    return { ...base, colors: { ...base.colors, background: t.colors.background, card: t.colors.surface, primary: t.colors.primary, text: t.colors.text, border: t.colors.border } };
  }, [t]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: t.colors.background }} />;
  if (signedIn && session.isError) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: t.colors.background }}>
        <ErrorState message={session.error.message} onRetry={() => session.refetch()} />
      </View>
    );
  }

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={t.scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.colors.background } }}>
        <Stack.Protected guard={hasMinistry}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={needsOnboarding}>
          <Stack.Screen name="boas-vindas" />
        </Stack.Protected>
        <Stack.Protected guard={auth.status === 'signed_out'}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Screen name="auth/callback" />
        <Stack.Screen name="convite/[code]" />
      </Stack>
      <UpdateBanner />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
        // Mutações marcadas com meta.errorTitle avisam o usuário em português
        mutationCache: new MutationCache({
          onError: (error, _vars, _ctx, mutation) => {
            const title = mutation.meta?.errorTitle;
            if (typeof title === 'string') Alert.alert(title, error.message || 'Tente novamente.');
          },
        }),
      }),
  );
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <WebFrame>
            <RootNavigator />
          </WebFrame>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
