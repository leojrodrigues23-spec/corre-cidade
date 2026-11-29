import { ExternalLink, Play } from 'lucide-react-native';
import { Linking, View } from 'react-native';

import { Card, Text } from '@/components/ui';
import { formatDuration, prettyUrl } from '@/lib/format';
import { palette, useTheme } from '@/theme';

export function YouTubeLogo({ size = 40 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size * 0.72, borderRadius: size * 0.22, backgroundColor: palette.youtube, alignItems: 'center', justifyContent: 'center' }}>
      <Play size={size * 0.34} color="#FFFFFF" fill="#FFFFFF" strokeWidth={0} />
    </View>
  );
}

export function YouTubeCard({ url, durationSec }: { url: string; durationSec?: number | null }) {
  const t = useTheme();
  return (
    <Card
      padding={12}
      onPress={() => Linking.openURL(url).catch(() => {})}
      accessibilityLabel="Ouvir no YouTube"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
    >
      <YouTubeLogo />
      <View style={{ flex: 1 }}>
        <Text variant="bodySemibold" weight="bold">
          Ouvir no YouTube
        </Text>
        <Text variant="caption" color="textSecondary" numberOfLines={1}>
          {prettyUrl(url)}
          {durationSec ? ` · ${formatDuration(durationSec)}` : ''}
        </Text>
      </View>
      <ExternalLink size={18} color={t.colors.textMuted} strokeWidth={1.8} />
    </Card>
  );
}
