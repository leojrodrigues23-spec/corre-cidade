import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ArrowRight, Check } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMe } from '@/api';
import { Button, Glow, Text } from '@/components/ui';
import { INTRO_SLIDES } from '@/lib/guide';
import { canManage } from '@/lib/roles';
import { usePreferences } from '@/store/preferences';
import { accents, useTheme } from '@/theme';

/** Apresentação do primeiro acesso (também pode ser revista em Perfil → Como usar o app). */
export default function IntroScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const me = useMe();
  const setSeenIntro = usePreferences((s) => s.setSeenIntro);
  const slides = useMemo(() => INTRO_SLIDES.filter((s) => !s.leaderOnly || canManage(me.role)), [me.role]);
  const [i, setI] = useState(0);
  const slide = slides[i];
  const last = i === slides.length - 1;
  const Icon = slide.icon;
  const accent = accents[slide.accent];

  const finish = () => {
    setSeenIntro(true);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <LinearGradient colors={[t.colors.heroFrom, t.colors.heroTo]} start={{ x: 0, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ flex: 1, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20, paddingHorizontal: 24 }}>
      <Glow color={t.colors.heroGlow} opacity={0.5} size={420} style={{ top: -160, right: -160 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }}>
        <Text variant="caption" color="rgba(255,255,255,0.6)">
          {i + 1} de {slides.length}
        </Text>
        {!last ? (
          <Pressable onPress={finish} accessibilityRole="button" hitSlop={10} style={{ minHeight: 44, justifyContent: 'center' }}>
            <Text variant="bodySemibold" color="rgba(255,255,255,0.8)">
              Pular
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 22 }} accessibilityLiveRegion="polite">
        <View style={{ width: 112, height: 112, borderRadius: 32, backgroundColor: accent.bg, alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={52} color={accent.fg} />
        </View>
        <Text variant="h1" color="#FFFFFF" align="center" accessibilityRole="header">
          {i === 0 ? `Olá, ${me.profile.fullName.split(' ')[0]}!` : slide.title}
        </Text>
        {i === 0 ? (
          <Text variant="bodySemibold" color="#C4B5FD" align="center">
            {slide.title} · {me.ministry.church}
          </Text>
        ) : null}
        <Text variant="subtitle" color="rgba(255,255,255,0.8)" align="center" style={{ maxWidth: 380, fontSize: 17, lineHeight: 25 }}>
          {slide.text}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 22 }}>
        {slides.map((s, k) => (
          <Pressable key={s.title} onPress={() => setI(k)} accessibilityRole="button" accessibilityLabel={`Ir para ${k + 1}`} hitSlop={8}>
            <View style={{ width: k === i ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: k === i ? '#FFFFFF' : 'rgba(255,255,255,0.3)' }} />
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {i > 0 ? <Button label="Voltar" variant="light" style={{ flex: 1 }} onPress={() => setI(i - 1)} /> : null}
        <Button label={last ? 'Começar' : 'Próximo'} iconRight={last ? Check : ArrowRight} style={{ flex: 2 }} onPress={() => (last ? finish() : setI(i + 1))} />
      </View>
    </LinearGradient>
  );
}
