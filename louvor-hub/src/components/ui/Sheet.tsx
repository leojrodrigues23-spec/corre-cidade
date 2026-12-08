import type { ReactNode } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { APP_MAX_WIDTH } from '@/lib/layout';
import { useTheme } from '@/theme';

import { KeyboardAware } from './KeyboardAware';
import { Text } from './Text';

type Props = { visible: boolean; onClose: () => void; title?: string; children: ReactNode };

/** Bottom sheet simples (Modal) com alça e título. */
export function Sheet({ visible, onClose, title, children }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAware style={{ justifyContent: 'flex-end' }}>
        <Pressable style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: t.colors.overlay }} onPress={onClose} accessibilityLabel="Fechar" />
        <View
          style={{
            backgroundColor: t.colors.surface,
            borderTopLeftRadius: t.radii.xxl,
            borderTopRightRadius: t.radii.xxl,
            paddingHorizontal: t.spacing.screen,
            paddingTop: 10,
            paddingBottom: insets.bottom + 16,
            maxHeight: '88%',
            width: '100%',
            maxWidth: APP_MAX_WIDTH,
            alignSelf: 'center',
          }}
        >
          <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: t.colors.border, marginBottom: 14 }} />
          {title ? (
            <Text variant="h3" style={{ marginBottom: 14 }} accessibilityRole="header">
              {title}
            </Text>
          ) : null}
          {children}
        </View>
      </KeyboardAware>
    </Modal>
  );
}
