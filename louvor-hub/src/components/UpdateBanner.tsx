import { Sparkles, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Text } from '@/components/ui';
import { useAppUpdate } from '@/hooks/useAppUpdate';
import { useTheme } from '@/theme';

/** Aviso flutuante: "Nova versão disponível — Atualizar". */
export function UpdateBanner() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { available, apply } = useAppUpdate();
  const [hidden, setHidden] = useState(false);
  if (!available || hidden) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: insets.top + 8, alignItems: 'center', paddingHorizontal: 12 }}>
      <View
        accessibilityRole="alert"
        style={{
          width: '100%',
          maxWidth: 520,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          padding: 12,
          paddingLeft: 14,
          borderRadius: t.radii.lg,
          backgroundColor: '#1E1B4B',
          shadowColor: '#000',
          shadowOpacity: 0.25,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
          elevation: 8,
        }}
      >
        <Sparkles size={20} color="#C4B5FD" />
        <View style={{ flex: 1 }}>
          <Text variant="bodySemibold" weight="bold" color="#FFFFFF">
            Nova versão disponível
          </Text>
          <Text variant="caption" color="rgba(255,255,255,0.75)">
            Toque em atualizar para usar as novidades.
          </Text>
        </View>
        <Button label="Atualizar" size="sm" onPress={apply} />
        <Pressable onPress={() => setHidden(true)} accessibilityRole="button" accessibilityLabel="Fechar aviso" hitSlop={10} style={{ padding: 4 }}>
          <X size={18} color="rgba(255,255,255,0.7)" />
        </Pressable>
      </View>
    </View>
  );
}
