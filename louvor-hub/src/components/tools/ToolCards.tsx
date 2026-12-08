import { router } from 'expo-router';
import { AudioWaveform, Metronome, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { IconTile, Text } from '@/components/ui';
import { useTheme, type AccentName } from '@/theme';

const TOOLS: { key: string; title: string; subtitle: string; icon: LucideIcon; accent: AccentName; href: '/ferramentas/afinador' | '/ferramentas/metronomo' }[] = [
  { key: 'afinador', title: 'Afinador', subtitle: 'Violão, guitarra, baixo, ukulele…', icon: AudioWaveform, accent: 'green', href: '/ferramentas/afinador' },
  { key: 'metronomo', title: 'Metrônomo', subtitle: 'Tap tempo, compassos, subdivisões', icon: Metronome, accent: 'orange', href: '/ferramentas/metronomo' },
];

/** Atalhos para o afinador e o metrônomo. */
export function ToolCards() {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      {TOOLS.map((tool) => (
        <Pressable
          key={tool.key}
          onPress={() => router.push(tool.href)}
          accessibilityRole="button"
          accessibilityLabel={tool.title}
          style={({ pressed }) => ({
            flex: 1,
            gap: 10,
            padding: 14,
            borderRadius: t.radii.lg,
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.divider,
            opacity: pressed ? 0.75 : 1,
          })}
        >
          <IconTile icon={tool.icon} accent={tool.accent} size={40} />
          <View>
            <Text variant="bodySemibold" weight="bold">
              {tool.title}
            </Text>
            <Text variant="caption" color="textMuted" numberOfLines={2}>
              {tool.subtitle}
            </Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}
