import { Minus, Plus, RotateCcw, Save } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Button, IconButton, Sheet, Text } from '@/components/ui';
import { formatKey } from '@/lib/chords/notation';
import { allKeys, isMinorKey, normalizeKey, semitonesBetween, transposeKey } from '@/lib/chords/transpose';
import type { ChordNotation } from '@/store/preferences';
import { useTheme } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  sourceKey: string;
  value: string;
  onChange: (key: string) => void;
  notation: ChordNotation;
  /** Exibe "Salvar neste ensaio" (líder, aberto a partir de um ensaio). */
  onSaveToRehearsal?: () => void;
  saving?: boolean;
};

export function TransposeSheet({ visible, onClose, sourceKey, value, onChange, notation, onSaveToRehearsal, saving }: Props) {
  const t = useTheme();
  const minor = isMinorKey(sourceKey);
  const diff = semitonesBetween(sourceKey, value);
  const signed = diff > 6 ? diff - 12 : diff;
  const step = (n: number) => onChange(transposeKey(value, n));
  return (
    <Sheet visible={visible} onClose={onClose} title="Transpor tom">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22, marginBottom: 6 }}>
        <IconButton icon={Minus} variant="muted" size={52} accessibilityLabel="Meio tom abaixo" onPress={() => step(-1)} />
        <View style={{ alignItems: 'center', minWidth: 96 }}>
          <Text variant="overline" color="primaryMuted">
            TOM
          </Text>
          <Text style={{ fontFamily: t.fonts.extrabold, fontSize: 40, lineHeight: 46 }} color="primary">
            {formatKey(value, notation)}
          </Text>
          <Text variant="caption" color="textSecondary">
            {signed === 0 ? 'tom da cifra' : `${signed > 0 ? '+' : ''}${signed} semitom${Math.abs(signed) === 1 ? '' : 's'}`}
          </Text>
        </View>
        <IconButton icon={Plus} variant="muted" size={52} accessibilityLabel="Meio tom acima" onPress={() => step(1)} />
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 16, justifyContent: 'center' }}>
        {allKeys(minor).map((k) => {
          const selected = normalizeKey(k) === normalizeKey(value);
          return (
            <Pressable
              key={k}
              onPress={() => onChange(k)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`Tom ${k}`}
              style={{
                width: 52,
                height: 44,
                borderRadius: t.radii.sm,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: selected ? t.colors.primary : t.colors.primarySoft,
              }}
            >
              <Text variant="bodySemibold" weight="bold" color={selected ? '#FFFFFF' : t.colors.primary}>
                {formatKey(k, notation)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label="Tom da cifra" icon={RotateCcw} variant="muted" style={{ flex: 1 }} onPress={() => onChange(sourceKey)} />
        {onSaveToRehearsal ? (
          <Button label="Salvar no ensaio" icon={Save} style={{ flex: 1 }} loading={saving} onPress={onSaveToRehearsal} />
        ) : (
          <Button label="Pronto" variant="dark" style={{ flex: 1 }} onPress={onClose} />
        )}
      </View>
      {onSaveToRehearsal ? (
        <Text variant="caption" color="textMuted" align="center" style={{ marginTop: 10 }}>
          O tom fica salvo só neste ensaio. A cifra original não muda.
        </Text>
      ) : null}
    </Sheet>
  );
}
