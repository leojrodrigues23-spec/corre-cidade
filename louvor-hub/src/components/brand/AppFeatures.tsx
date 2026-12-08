import { View } from 'react-native';

import { Card, IconTile, SectionHeader, Text } from '@/components/ui';
import { FEATURES, GETTING_STARTED } from '@/lib/guide';
import { useTheme } from '@/theme';

/** "Para que serve" + "Como começar" — mostrado abaixo do login para quem ainda não conhece o app. */
export function AppFeatures() {
  const t = useTheme();
  return (
    <View style={{ gap: 12, marginTop: 12 }}>
      <SectionHeader variant="overline" title="Para que serve o Louvor Hub" style={{ marginLeft: 4 }} />
      <Card style={{ gap: 16 }}>
        <Text variant="subtitle" color="textSecondary">
          O app da equipe de louvor da sua igreja: tudo o que a banda precisa para o ensaio e o culto, sem se perder no grupo do WhatsApp.
        </Text>
        {FEATURES.map((f) => (
          <View key={f.title} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <IconTile icon={f.icon} accent={f.accent} size={40} />
            <View style={{ flex: 1 }}>
              <Text variant="bodySemibold" weight="bold">
                {f.title}
              </Text>
              <Text variant="caption" color="textSecondary">
                {f.text}
              </Text>
            </View>
          </View>
        ))}
      </Card>

      <SectionHeader variant="overline" title="Como começar" style={{ marginLeft: 4, marginTop: 8 }} />
      <Card style={{ gap: 14 }}>
        {GETTING_STARTED.map((s, i) => (
          <View key={s.title} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: t.colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
              <Text weight="bold" color="primary">
                {i + 1}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="bodySemibold" weight="bold">
                {s.title}
              </Text>
              <Text variant="caption" color="textSecondary">
                {s.text}
              </Text>
            </View>
          </View>
        ))}
      </Card>
      <Text variant="caption" color="textMuted" align="center" style={{ marginTop: 4 }}>
        Os dados da sua equipe só são vistos por quem faz parte dela.
      </Text>
    </View>
  );
}
