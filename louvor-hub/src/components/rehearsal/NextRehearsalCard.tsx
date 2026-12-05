import { router } from 'expo-router';
import { CalendarDays, ChevronRight, Church, Clock, MapPin, Music, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import type { RehearsalSummary } from '@/api';
import { AvatarStack, HeroCard, Text } from '@/components/ui';
import { formatRelativeDay, formatShortDate, formatTimeRange } from '@/lib/format';
import { useTheme } from '@/theme';

function Meta({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
      <Icon size={16} color="#C4B5FD" strokeWidth={1.8} />
      <Text variant="subtitle" color="rgba(255,255,255,0.86)" style={{ fontSize: 14 }} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Card grande do próximo ensaio (Home). */
export function NextRehearsalCard({ rehearsal }: { rehearsal: RehearsalSummary }) {
  const t = useTheme();
  const shown = rehearsal.confirmed.slice(0, 4);
  return (
    <HeroCard>
      <Music size={96} color="#FFFFFF" strokeWidth={1.2} style={{ position: 'absolute', right: 18, top: 10, opacity: 0.1 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ backgroundColor: 'rgba(124,58,237,0.38)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
          <Text variant="overline" color="#DDD6FE">
            PRÓXIMO ENSAIO
          </Text>
        </View>
        <Text variant="subtitle" color="rgba(255,255,255,0.7)">
          {formatRelativeDay(rehearsal.startsAt)}
        </Text>
      </View>
      <Text variant="h2" color="#FFFFFF" style={{ marginTop: 12 }} numberOfLines={2}>
        {rehearsal.title}
      </Text>
      <View style={{ gap: 10, marginTop: 14 }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Meta icon={CalendarDays} label={formatShortDate(rehearsal.startsAt)} />
          <Meta icon={Clock} label={formatTimeRange(rehearsal.startsAt, rehearsal.endsAt)} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Meta icon={MapPin} label={rehearsal.location} />
          <Meta icon={Church} label={rehearsal.church} />
        </View>
      </View>
      <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.12)', marginVertical: 16 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <AvatarStack profiles={shown} size={28} ring={t.colors.heroFrom} />
        <Text variant="subtitle" color="rgba(255,255,255,0.8)" style={{ flex: 1, fontSize: 12.5 }} numberOfLines={1}>
          {rehearsal.confirmed.length ? `+${rehearsal.confirmed.length} confirmados` : 'Ninguém confirmou ainda'}
        </Text>
        <Pressable
          onPress={() => router.push(`/ensaio/${rehearsal.id}`)}
          accessibilityRole="button"
          accessibilityLabel="Ver ensaio"
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            backgroundColor: '#FFFFFF',
            height: 44,
            paddingHorizontal: 14,
            borderRadius: 12,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Text variant="button" color="#0F172A">
            Ver ensaio
          </Text>
          <ChevronRight size={16} color={t.colors.primary} strokeWidth={2.6} />
        </Pressable>
      </View>
    </HeroCard>
  );
}
