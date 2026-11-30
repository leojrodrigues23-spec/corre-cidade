import { View } from 'react-native';

import { GradientHeader, Text } from '@/components/ui';

import { Logo } from './Logo';

/** Topo das telas de login/cadastro. */
export function AuthHero({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <GradientHeader style={{ paddingBottom: 30 }}>
      <View style={{ marginTop: 18 }}>
        <View style={{ alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 }}>
          <Logo size={34} wordmarkColor="#0F172A" />
        </View>
        <Text variant="h1" color="#FFFFFF" style={{ marginTop: 22 }}>
          {title}
        </Text>
        <Text variant="body" color="rgba(255,255,255,0.78)" style={{ marginTop: 6 }}>
          {subtitle}
        </Text>
      </View>
    </GradientHeader>
  );
}
