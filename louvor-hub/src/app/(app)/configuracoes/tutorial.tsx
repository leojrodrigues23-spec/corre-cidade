import { router } from 'expo-router';
import { ChevronDown, ChevronUp, Crown, PlayCircle } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useMe } from '@/api';
import { StackHeader } from '@/components/navigation/StackHeader';
import { Button, Card, IconTile, Screen, Text } from '@/components/ui';
import { GUIDE } from '@/lib/guide';
import { canManage } from '@/lib/roles';
import { useTheme } from '@/theme';

function Steps({ items }: { items: string[] }) {
  const t = useTheme();
  return (
    <View style={{ gap: 10 }}>
      {items.map((s, i) => (
        <View key={s} style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: t.colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginTop: 0 }}>
            <Text variant="caption" weight="bold" color="primary">
              {i + 1}
            </Text>
          </View>
          <Text variant="body" color="textSecondary" style={{ flex: 1 }}>
            {s}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Perfil → Como usar o app: cada parte explicada, com dicas extras para líderes. */
export default function TutorialScreen() {
  const t = useTheme();
  const me = useMe();
  const leader = canManage(me.role);
  const [open, setOpen] = useState<string | null>(GUIDE[0].title);

  return (
    <Screen>
      <StackHeader title="Como usar o app" />
      <Text variant="subtitle" color="textSecondary" style={{ marginBottom: 14 }}>
        Toque em cada parte para ver o passo a passo.{leader ? ' As dicas marcadas com a coroa são para líderes.' : ''}
      </Text>
      <View style={{ gap: 10 }}>
        {GUIDE.map((g) => {
          const expanded = open === g.title;
          return (
            <Card key={g.title} padding={0}>
              <Pressable
                onPress={() => setOpen(expanded ? null : g.title)}
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 64 }}
              >
                <IconTile icon={g.icon} accent={g.accent} size={40} />
                <Text variant="bodySemibold" weight="bold" style={{ flex: 1 }}>
                  {g.title}
                </Text>
                {expanded ? <ChevronUp size={20} color={t.colors.textMuted} /> : <ChevronDown size={20} color={t.colors.textMuted} />}
              </Pressable>
              {expanded ? (
                <View style={{ paddingHorizontal: 14, paddingBottom: 16, gap: 14 }}>
                  <Steps items={g.steps} />
                  {leader && g.leaderSteps ? (
                    <View style={{ gap: 10, padding: 12, borderRadius: t.radii.md, backgroundColor: t.colors.surfaceMuted }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Crown size={16} color={t.colors.primary} />
                        <Text variant="caption" weight="bold" color="primary">
                          PARA LÍDERES
                        </Text>
                      </View>
                      <Steps items={g.leaderSteps} />
                    </View>
                  ) : null}
                </View>
              ) : null}
            </Card>
          );
        })}
      </View>
      <Button label="Ver a apresentação de novo" icon={PlayCircle} variant="soft" style={{ marginTop: 20 }} fullWidth onPress={() => router.push('/apresentacao')} />
    </Screen>
  );
}
