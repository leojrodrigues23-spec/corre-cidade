import type { BottomTabBarProps } from 'expo-router/tabs';
import { CalendarDays, House, MessageCircle, Music, User, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui';
import { useUnreadCount } from '@/api';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useTheme } from '@/theme';

const TABS: Record<string, { label: string; icon: LucideIcon }> = {
  index: { label: 'Início', icon: House },
  agenda: { label: 'Agenda', icon: CalendarDays },
  repertorio: { label: 'Repertório', icon: Music },
  chat: { label: 'Chat', icon: MessageCircle },
  perfil: { label: 'Perfil', icon: User },
};

/** Barra de abas do protótipo: ícone em traço fino; aba ativa em roxo com fundo "pill". */
export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const unread = useUnreadCount();
  const desktop = useIsDesktop();
  if (desktop) return null; // no computador a navegação fica no menu lateral
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: t.colors.tabBar,
        borderTopWidth: 1,
        borderTopColor: t.colors.divider,
        paddingTop: 8,
        paddingBottom: Math.max(insets.bottom, 10),
        paddingHorizontal: 6,
      }}
    >
      {state.routes.map((route, index) => {
        const meta = TABS[route.name];
        if (!meta) return null;
        const focused = state.index === index;
        const color = focused ? t.colors.primary : t.colors.textMuted;
        const Icon = meta.icon;
        const badge = route.name === 'chat' && unread > 0 ? unread : 0;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={badge ? `${meta.label}, ${badge} não lidas` : meta.label}
            onPress={() => navigateToTab(route.key)}
            style={{ flex: 1, alignItems: 'center', gap: 3, minHeight: 48 }}
          >
            <View
              style={{
                width: 50,
                height: 32,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: focused ? t.colors.primarySoft : 'transparent',
              }}
            >
              <Icon size={22} color={color} strokeWidth={focused ? 2.1 : 1.7} />
              {badge ? (
                <View
                  style={{
                    position: 'absolute',
                    top: 0,
                    right: 8,
                    minWidth: 16,
                    height: 16,
                    paddingHorizontal: 4,
                    borderRadius: 8,
                    backgroundColor: t.colors.danger,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1.5,
                    borderColor: t.colors.tabBar,
                  }}
                >
                  <Text style={{ fontFamily: t.fonts.bold, fontSize: 9, lineHeight: 11 }} color="#FFFFFF">
                    {badge > 9 ? '9+' : badge}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text variant="tab" color={color} weight={focused ? 'bold' : 'semibold'}>
              {meta.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
