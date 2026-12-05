import { Image } from 'expo-image';
import { Check, CheckCheck } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Avatar, Text } from '@/components/ui';
import { MOCK_STAGE_IMAGE } from '@/data/mock';
import { formatTime } from '@/lib/format';
import type { Message, Profile } from '@/types/models';
import { avatarGradients, useTheme } from '@/theme';

import { AudioMessage } from './AudioMessage';

const STAGE = require('../../../assets/images/mock/palco.png');

type Props = {
  message: Message;
  author: Profile | null;
  mine: boolean;
  showName: boolean;
  showAvatar: boolean;
  /** Lida por pelo menos uma outra pessoa. */
  read: boolean;
  onOpenImage?: (uri: string) => void;
};

/** Renderiza **negrito** simples. */
function RichText({ text, color, bold }: { text: string; color: string; bold: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <Text variant="body" color={color}>
      {parts.map((p, i) =>
        p.startsWith('**') ? (
          <Text key={i} variant="body" color={color} style={{ fontFamily: bold }}>
            {p.slice(2, -2)}
          </Text>
        ) : (
          p
        ),
      )}
    </Text>
  );
}

export function MessageBubble({ message, author, mine, showName, showAvatar, read, onOpenImage }: Props) {
  const t = useTheme();
  const fg = mine ? '#FFFFFF' : t.colors.text;
  const metaColor = mine ? 'rgba(255,255,255,0.75)' : t.colors.textMuted;
  const nameColor = avatarGradients[author?.color ?? 'purple']?.[1] ?? t.colors.primary;
  const imageSource = message.mediaUrl === MOCK_STAGE_IMAGE ? STAGE : message.mediaUrl ? { uri: message.mediaUrl } : null;
  const ReadIcon = read ? CheckCheck : Check;

  return (
    <View style={{ flexDirection: 'row', justifyContent: mine ? 'flex-end' : 'flex-start', alignItems: 'flex-end', gap: 8, marginTop: showName ? 10 : 3 }}>
      {!mine ? <View style={{ width: 32 }}>{showAvatar ? <Avatar profile={author} size={32} /> : null}</View> : null}
      <View style={{ maxWidth: '78%' }}>
        {showName && !mine ? (
          <Text variant="caption" weight="bold" color={nameColor} style={{ marginBottom: 4, marginLeft: 4 }}>
            {author?.displayName ?? 'Alguém'}
          </Text>
        ) : null}
        <View
          accessible
          accessibilityLabel={`${mine ? 'Você' : (author?.displayName ?? '')}: ${
            message.type === 'audio' ? 'mensagem de áudio' : message.type === 'image' ? `foto${message.content ? `, ${message.content}` : ''}` : (message.content ?? '')
          }, ${formatTime(message.createdAt)}`}
          style={{
            backgroundColor: mine ? t.colors.bubbleMine : t.colors.bubbleOther,
            borderRadius: 18,
            borderBottomRightRadius: mine ? 6 : 18,
            borderTopLeftRadius: mine ? 18 : 6,
            padding: message.type === 'image' ? 6 : 12,
            paddingBottom: 8,
            ...(mine ? t.shadows.fab : t.shadows.soft),
            ...(t.scheme === 'dark' && !mine ? { borderWidth: 1, borderColor: t.colors.border } : null),
          }}
        >
          {message.type === 'image' && imageSource ? (
            <Pressable onPress={() => typeof imageSource === 'object' && 'uri' in imageSource && onOpenImage?.(imageSource.uri)} accessibilityLabel="Abrir foto">
              <Image source={imageSource} style={{ width: 236, height: 148, borderRadius: 14 }} contentFit="cover" transition={150} />
            </Pressable>
          ) : null}
          {message.type === 'audio' ? (
            <AudioMessage url={message.mediaUrl} durationSec={message.durationSec ?? 0} waveform={message.waveform ?? []} mine={mine} />
          ) : null}
          {message.content ? (
            <View style={message.type === 'image' ? { paddingHorizontal: 6, paddingTop: 8 } : null}>
              <RichText text={message.content} color={fg} bold={t.fonts.bold} />
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', alignSelf: 'flex-end', alignItems: 'center', gap: 4, marginTop: 4, paddingRight: message.type === 'image' ? 6 : 0 }}>
            <Text style={{ fontFamily: t.fonts.medium, fontSize: 11 }} color={metaColor}>
              {formatTime(message.createdAt)}
            </Text>
            {mine ? <ReadIcon size={14} color={read ? '#DDD6FE' : metaColor} strokeWidth={2.2} accessibilityLabel={read ? 'Lida' : 'Enviada'} /> : null}
          </View>
        </View>
      </View>
    </View>
  );
}

export function DateSeparator({ label }: { label: string }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', marginVertical: 10 }}>
      <View style={{ backgroundColor: t.colors.surface, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, ...t.shadows.soft }}>
        <Text variant="caption" weight="semibold" color="textSecondary">
          {label}
        </Text>
      </View>
    </View>
  );
}
