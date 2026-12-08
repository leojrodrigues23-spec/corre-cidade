import { Check, X } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { STATUS_LABEL } from '@/lib/roles';
import type { PresenceStatus } from '@/types/models';
import { useTheme } from '@/theme';

import { Text } from './Text';

type Props = {
  status: PresenceStatus | 'invite';
  /** "dot" (lista de ensaios) ou "icon" (escala, com ✓). */
  indicator?: 'dot' | 'icon';
  onPress?: () => void;
};

/** Chip de status: Confirmado (verde), Pendente (âmbar), Recusado (vermelho), Convidar (roxo). */
export function StatusChip({ status, indicator = 'dot', onPress }: Props) {
  const t = useTheme();
  const c = t.colors;
  const map = {
    confirmed: { bg: c.successSoft, fg: c.success, label: STATUS_LABEL.confirmed },
    pending: { bg: c.warningSoft, fg: c.warning, label: STATUS_LABEL.pending },
    declined: { bg: c.dangerSoft, fg: c.danger, label: STATUS_LABEL.declined },
    invite: { bg: c.primarySoft, fg: c.primary, label: 'Convidar' },
  }[status];

  let lead: React.ReactNode = null;
  if (status !== 'invite') {
    if (indicator === 'icon' && status === 'confirmed') lead = <Check size={13} color={map.fg} strokeWidth={2.6} />;
    else if (indicator === 'icon' && status === 'declined') lead = <X size={13} color={map.fg} strokeWidth={2.6} />;
    else lead = <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: map.fg }} />;
  }

  const chip = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 10,
        height: 26,
        borderRadius: t.radii.pill,
        backgroundColor: map.bg,
      }}
    >
      {lead}
      <Text variant="caption" weight="semibold" color={map.fg}>
        {map.label}
      </Text>
    </View>
  );

  if (!onPress) return chip;
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button" accessibilityLabel={map.label}>
      {chip}
    </Pressable>
  );
}
