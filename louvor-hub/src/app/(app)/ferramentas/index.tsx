import { StackHeader } from '@/components/navigation/StackHeader';
import { ToolCards } from '@/components/tools/ToolCards';
import { Screen, Text } from '@/components/ui';

/** Ferramentas do músico: afinador e metrônomo. */
export default function ToolsScreen() {
  return (
    <Screen>
      <StackHeader title="Ferramentas" />
      <Text variant="body" color="textSecondary" style={{ marginBottom: 16 }}>
        Para afinar e treinar o tempo antes do ensaio.
      </Text>
      <ToolCards />
    </Screen>
  );
}
