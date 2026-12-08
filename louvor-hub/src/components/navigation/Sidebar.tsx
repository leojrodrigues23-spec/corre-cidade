import { router, usePathname, type Href } from 'expo-router';
import { AudioWaveform, CalendarDays, Eye, House, MessageCircle, Metronome, Music, Sparkles, User, Users, type LucideIcon } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';

import { useMe, useUnreadCount } from '@/api';
import { Logo } from '@/components/brand/Logo';
import { Avatar, Text } from '@/components/ui';
import { SIDEBAR_WIDTH } from '@/lib/layout';
import { MEMBER_ROLE_LABEL } from '@/lib/roles';
import { useTheme } from '@/theme';

type Item = { key: string; label: string; icon: LucideIcon; href: Href; match: (p: string) => boolean };

const MAIN: Item[] = [
  { key: 'inicio', label: 'Início', icon: House, href: '/', match: (p) => p === '/' },
  { key: 'agenda', label: 'Agenda', icon: CalendarDays, href: '/agenda', match: (p) => p.startsWith('/agenda') || p.startsWith('/ensaio') },
  { key: 'repertorio', label: 'Repertório', icon: Music, href: '/repertorio', match: (p) => p.startsWith('/repertorio') || p.startsWith('/musica') },
  { key: 'chat', label: 'Chat', icon: MessageCircle, href: '/chat', match: (p) => p.startsWith('/chat') },
  { key: 'perfil', label: 'Perfil', icon: User, href: '/perfil', match: (p) => p.startsWith('/perfil') || (p.startsWith('/configuracoes') && !SHORTCUT_PATHS.some((s) => p.startsWith(s))) },
];

const SHORTCUTS: Item[] = [
  { key: 'integrantes', label: 'Integrantes', icon: Users, href: '/configuracoes/integrantes', match: (p) => p.startsWith('/configuracoes/integrante') },
  { key: 'exibicao', label: 'Exibição das músicas', icon: Eye, href: '/configuracoes/exibicao', match: (p) => p.startsWith('/configuracoes/exibicao') },
  { key: 'novidades', label: 'Novidades', icon: Sparkles, href: '/configuracoes/novidades', match: (p) => p.startsWith('/configuracoes/novidades') },
];
const TOOLS: Item[] = [
  { key: 'afinador', label: 'Afinador', icon: AudioWaveform, href: '/ferramentas/afinador', match: (p) => p.startsWith('/ferramentas/afinador') },
  { key: 'metronomo', label: 'Metrônomo', icon: Metronome, href: '/ferramentas/metronomo', match: (p) => p.startsWith('/ferramentas/metronomo') },
];
const SHORTCUT_PATHS = ['/configuracoes/integrante', '/configuracoes/exibicao', '/configuracoes/novidades'];

/** Menu lateral do computador (substitui a barra de abas de baixo). */
export function Sidebar() {
  const t = useTheme();
  const me = useMe();
  const unread = useUnreadCount();
  const path = usePathname();

  const go = (href: Href) => {
    // volta para a raiz da pilha antes de trocar de seção
    if (router.canDismiss()) router.dismissAll();
    router.navigate(href);
  };

  const row = (item: Item, badge = 0) => {
    const active = item.match(path);
    const color = active ? t.colors.primary : t.colors.textSecondary;
    const Icon = item.icon;
    return (
      <Pressable
        key={item.key}
        onPress={() => go(item.href)}
        accessibilityRole="link"
        accessibilityState={{ selected: active }}
        accessibilityLabel={badge ? `${item.label}, ${badge} não lidas` : item.label}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 12,
          minHeight: 44,
          borderRadius: 12,
          backgroundColor: active ? t.colors.primarySoft : pressed || hovered ? t.colors.surfaceMuted : 'transparent',
        })}
      >
        <Icon size={20} color={color} strokeWidth={active ? 2.2 : 1.8} />
        <Text variant="bodySemibold" color={active ? 'primary' : 'text'} weight={active ? 'bold' : 'semibold'} style={{ flex: 1 }} numberOfLines={1}>
          {item.label}
        </Text>
        {badge ? (
          <View style={{ minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: t.colors.danger, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: t.fonts.bold, fontSize: 11, lineHeight: 13 }} color="#FFFFFF">
              {badge > 99 ? '99+' : badge}
            </Text>
          </View>
        ) : null}
      </Pressable>
    );
  };

  return (
    <View style={{ width: SIDEBAR_WIDTH, backgroundColor: t.colors.surface, borderRightWidth: 1, borderRightColor: t.colors.divider }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 4, flexGrow: 1 }}>
        <View style={{ paddingHorizontal: 6, paddingTop: 8, paddingBottom: 18 }}>
          <Logo size={34} />
          <Text variant="caption" color="textMuted" style={{ marginTop: 10 }} numberOfLines={2}>
            {me.ministry.name}
          </Text>
        </View>
        {MAIN.map((i) => row(i, i.key === 'chat' ? unread : 0))}
        <Text variant="overline" color="textMuted" style={{ marginTop: 22, marginBottom: 6, marginLeft: 12 }}>
          ATALHOS
        </Text>
        {SHORTCUTS.map((i) => row(i))}
        <Text variant="overline" color="textMuted" style={{ marginTop: 22, marginBottom: 6, marginLeft: 12 }}>
          FERRAMENTAS
        </Text>
        {TOOLS.map((i) => row(i))}
        <View style={{ flex: 1 }} />
        <Pressable
          onPress={() => go('/perfil')}
          accessibilityRole="link"
          accessibilityLabel="Meu perfil"
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, marginTop: 16, borderRadius: 14, backgroundColor: pressed ? t.colors.surfaceMuted : t.colors.background })}
        >
          <Avatar profile={me.profile} size={36} />
          <View style={{ flex: 1 }}>
            <Text variant="bodySemibold" numberOfLines={1}>
              {me.profile.fullName}
            </Text>
            <Text variant="caption" color="textMuted" numberOfLines={1}>
              {[me.profile.title, MEMBER_ROLE_LABEL[me.role]].filter(Boolean).join(' · ')}
            </Text>
          </View>
        </Pressable>
      </ScrollView>
    </View>
  );
}
