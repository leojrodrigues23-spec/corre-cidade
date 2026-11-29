import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { Children, isValidElement, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { useTheme, type AccentName } from '@/theme';

import { Card } from './Card';
import { IconTile } from './IconTile';
import { Text } from './Text';

type Props = {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  accent?: AccentName;
  value?: string;
  right?: ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  destructive?: boolean;
  accessibilityHint?: string;
};

/** Linha de lista (configurações, menus): ícone colorido, título, valor e chevron. */
export function ListRow({ title, subtitle, icon, accent = 'purple', value, right, onPress, chevron = !!onPress && !right, destructive, accessibilityHint }: Props) {
  const t = useTheme();
  const content = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 14, paddingVertical: 8 }}>
      {icon ? <IconTile icon={icon} accent={destructive ? 'pink' : accent} size={34} /> : null}
      <View style={{ flex: 1 }}>
        <Text variant="bodySemibold" color={destructive ? 'danger' : 'text'} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="subtitle" color="textSecondary" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="subtitle" color="textMuted" numberOfLines={1} style={{ maxWidth: 140 }}>
          {value}
        </Text>
      ) : null}
      {right}
      {chevron ? <ChevronRight size={18} color={t.colors.textMuted} strokeWidth={2} /> : null}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={value ? `${title}, ${value}` : title}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => ({ backgroundColor: pressed ? t.colors.surfaceMuted : 'transparent' })}
    >
      {content}
    </Pressable>
  );
}

/** Grupo de linhas dentro de um card, com divisórias. */
export function ListGroup({ children }: { children: ReactNode }) {
  const t = useTheme();
  const items = Children.toArray(children).filter(isValidElement);
  return (
    <Card padding={0} style={{ overflow: 'hidden' }}>
      {items.map((child, i) => (
        <View key={i}>
          {i > 0 ? <View style={{ height: 1, backgroundColor: t.colors.divider, marginLeft: 14 }} /> : null}
          {child}
        </View>
      ))}
    </Card>
  );
}
