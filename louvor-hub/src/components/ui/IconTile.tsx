import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { accents, useTheme, type AccentName } from '@/theme';

type Props = { icon: LucideIcon; accent?: AccentName; size?: number; iconSize?: number; radius?: number };

/** Quadrado arredondado colorido com ícone (atalhos, linhas de configuração, cards de música). */
export function IconTile({ icon: Icon, accent = 'purple', size = 36, iconSize, radius }: Props) {
  const t = useTheme();
  const a = accents[accent];
  const dark = t.scheme === 'dark';
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius ?? Math.round(size * 0.3),
        backgroundColor: dark ? `${a.fg}26` : a.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon size={iconSize ?? Math.round(size * 0.5)} color={a.fg} strokeWidth={1.9} />
    </View>
  );
}
