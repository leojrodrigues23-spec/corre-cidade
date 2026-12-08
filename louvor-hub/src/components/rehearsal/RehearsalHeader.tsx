import { router } from 'expo-router';
import { ChevronLeft, Clock, EllipsisVertical, MapPin, MessageCircle, Music, Users } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { GradientHeader, IconButton, SegmentedTabs, Skeleton, Text } from '@/components/ui';
import { formatLongDate, formatTimeRange } from '@/lib/format';
import type { Rehearsal } from '@/types/models';

export type RehearsalTab = 'musicas' | 'escala' | 'chat';

type Props = { rehearsal?: Rehearsal; tab: RehearsalTab; onTabChange: (t: RehearsalTab) => void; onMenu?: () => void; right?: ReactNode };

export function RehearsalHeader({ rehearsal, tab, onTabChange, onMenu }: Props) {
  return (
    <GradientHeader>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <IconButton icon={ChevronLeft} variant="glass" accessibilityLabel="Voltar" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Text variant="bodySemibold" color="#FFFFFF" accessibilityRole="header">
          Detalhes do Ensaio
        </Text>
        <IconButton icon={EllipsisVertical} variant="glass" accessibilityLabel="Mais opções" onPress={onMenu} />
      </View>

      {rehearsal ? (
        <>
          <View style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(124,58,237,0.38)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
            <Text variant="overline" color="#DDD6FE">
              {rehearsal.serviceType.toUpperCase()}
            </Text>
          </View>
          <Text variant="h1" color="#FFFFFF" style={{ marginTop: 10 }}>
            {formatLongDate(rehearsal.startsAt)}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 6, flexWrap: 'wrap' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Clock size={15} color="#C4B5FD" strokeWidth={1.9} />
              <Text variant="subtitle" color="rgba(255,255,255,0.85)" style={{ fontSize: 14 }}>
                {formatTimeRange(rehearsal.startsAt, rehearsal.endsAt)}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
              <MapPin size={15} color="#C4B5FD" strokeWidth={1.9} />
              <Text variant="subtitle" color="rgba(255,255,255,0.85)" style={{ fontSize: 14 }} numberOfLines={1}>
                {rehearsal.location} · {rehearsal.church}
              </Text>
            </View>
          </View>
        </>
      ) : (
        <View style={{ gap: 10 }}>
          <Skeleton width={130} height={22} radius={11} style={{ opacity: 0.25 }} />
          <Skeleton width="80%" height={28} style={{ opacity: 0.25 }} />
          <Skeleton width="60%" height={14} style={{ opacity: 0.25 }} />
        </View>
      )}

      <SegmentedTabs<RehearsalTab>
        style={{ marginTop: 18 }}
        value={tab}
        onChange={onTabChange}
        tabs={[
          { key: 'musicas', label: 'Músicas', icon: Music },
          { key: 'escala', label: 'Escala', icon: Users },
          { key: 'chat', label: 'Chat', icon: MessageCircle },
        ]}
      />
    </GradientHeader>
  );
}
