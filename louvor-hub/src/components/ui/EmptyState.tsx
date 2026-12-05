import { CircleAlert, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { useTheme } from '@/theme';

import { Button } from './Button';
import { IconTile } from './IconTile';
import { Text } from './Text';

type Props = { icon?: LucideIcon; title: string; message?: string; actionLabel?: string; onAction?: () => void };

export function EmptyState({ icon, title, message, actionLabel, onAction }: Props) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 36, paddingHorizontal: 24, gap: 10 }}>
      {icon ? <IconTile icon={icon} size={56} accent="purple" /> : null}
      <Text variant="title" align="center" style={{ marginTop: 6 }}>
        {title}
      </Text>
      {message ? (
        <Text variant="subtitle" color="textSecondary" align="center" style={{ maxWidth: 280 }}>
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} variant="soft" size="sm" style={{ marginTop: t.spacing.sm }} /> : null}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <EmptyState
      icon={CircleAlert}
      title="Algo deu errado"
      message={message ?? 'Não foi possível carregar os dados. Verifique sua conexão e tente novamente.'}
      actionLabel={onRetry ? 'Tentar novamente' : undefined}
      onAction={onRetry}
    />
  );
}
