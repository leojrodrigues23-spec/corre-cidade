import { useSegments } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';

import { Logo } from '@/components/brand/Logo';
import { Glow, Text } from '@/components/ui';
import { APP_MAX_WIDTH, DESKTOP_BREAKPOINT, SIDE_PANEL_BREAKPOINT, WIDE_BREAKPOINT } from '@/lib/layout';
import { FEATURES } from '@/lib/guide';
import { useTheme } from '@/theme';

/**
 * No navegador do computador: login e convites ficam numa coluna centralizada (como no celular),
 * com o fundo da marca dos lados e, em telas bem largas, um painel de apresentação.
 * No celular e no app nativo não muda nada.
 */
export function WebFrame({ children }: { children: ReactNode }) {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const segments = useSegments() as string[];
  if (Platform.OS !== 'web' || width < WIDE_BREAKPOINT) return <>{children}</>;
  // Dentro do app, no computador, ocupa a tela toda (menu lateral + conteúdo largo)
  if (width >= DESKTOP_BREAKPOINT && segments[0] === '(app)' && segments[1] !== 'apresentacao') {
    return <View style={{ flex: 1, backgroundColor: t.colors.background }}>{children}</View>;
  }
  const showPanel = width >= SIDE_PANEL_BREAKPOINT;

  return (
    <LinearGradient colors={['#0B1020', '#1E1645']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, flexDirection: 'row', justifyContent: 'center' }}>
      <Glow color="#7C3AED" opacity={0.35} size={700} style={{ top: -300, left: -200 }} />
      <Glow color="#A78BFA" opacity={0.15} size={600} style={{ bottom: -300, right: -200 }} />
      {showPanel ? (
        <View style={{ width: 420, marginRight: 64, justifyContent: 'center', gap: 28 }}>
          <Logo size={48} wordmarkColor="#FFFFFF" />
          <Text variant="display" color="#FFFFFF">
            Ensaios, escala, cifras e o chat da equipe de louvor.
          </Text>
          <View style={{ gap: 14 }}>
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <View key={f.title} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                  <Icon size={20} color="#C4B5FD" />
                  <Text variant="body" color="rgba(255,255,255,0.8)" style={{ flex: 1 }}>
                    <Text variant="bodySemibold" color="#FFFFFF">
                      {f.title}.{' '}
                    </Text>
                    {f.text}
                  </Text>
                </View>
              );
            })}
          </View>
          <Text variant="caption" color="rgba(255,255,255,0.55)">
            Dica: no celular, abra este site e adicione à tela inicial para usar como aplicativo.
          </Text>
        </View>
      ) : null}
      <View
        style={{
          width: '100%',
          maxWidth: APP_MAX_WIDTH,
          backgroundColor: t.colors.background,
          overflow: 'hidden',
          // sombra para destacar a "coluna" do app
          shadowColor: '#000',
          shadowOpacity: 0.45,
          shadowRadius: 40,
          shadowOffset: { width: 0, height: 0 },
        }}
      >
        {children}
      </View>
    </LinearGradient>
  );
}
