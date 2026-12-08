import { router } from 'expo-router';
import { CalendarPlus, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCreateRehearsal, useMe } from '@/api';
import { Button, Chip, IconButton, Text, TextField } from '@/components/ui';
import { formatDay, formatMonthShort, formatWeekdayShort } from '@/lib/format';
import { canManage } from '@/lib/roles';
import { useTheme } from '@/theme';
import { Alert } from '@/lib/alert';

const SERVICE_TYPES = ['Culto de Domingo', 'Ensaio Geral', 'Culto de Santa Ceia', 'Culto de Jovens', 'Cantata de Natal'];
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export default function NewRehearsalScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const me = useMe();
  const create = useCreateRehearsal(me.ministry.id);
  const [days] = useState(() => Array.from({ length: 28 }, (_, i) => new Date(Date.now() + i * 86_400_000)));
  const [service, setService] = useState(SERVICE_TYPES[0]);
  const [custom, setCustom] = useState('');
  const [day, setDay] = useState(days[1]);
  const [start, setStart] = useState('19:30');
  const [end, setEnd] = useState('21:30');
  const [location, setLocation] = useState('Sala de Louvor');

  if (!canManage(me.role)) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: t.colors.background }}>
        <Text variant="title" align="center">
          Só líderes e administradores podem criar ensaios.
        </Text>
        <Button label="Voltar" variant="muted" onPress={() => router.back()} style={{ marginTop: 16 }} />
      </View>
    );
  }

  const submit = () => {
    const type = service === 'Outro' ? custom.trim() : service;
    if (!type) return Alert.alert('Informe o tipo de culto');
    if (!TIME_RE.test(start) || !TIME_RE.test(end)) return Alert.alert('Horário inválido', 'Use o formato 19:30.');
    if (end <= start) return Alert.alert('Horário inválido', 'O término deve ser depois do início.');
    if (!location.trim()) return Alert.alert('Informe o local');
    const at = (hhmm: string) => {
      const [h, m] = hhmm.split(':').map(Number);
      const d = new Date(day);
      d.setHours(h, m, 0, 0);
      return d.toISOString();
    };
    create.mutate(
      { serviceType: type, startsAt: at(start), endsAt: at(end), location: location.trim() },
      {
        onSuccess: (r) => router.replace(`/ensaio/${r.id}`),
        onError: () => Alert.alert('Não foi possível criar o ensaio', 'Tente novamente.'),
      },
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background, paddingTop: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: t.spacing.screen, marginBottom: 12 }}>
        <Text variant="h2" style={{ flex: 1 }} accessibilityRole="header">
          Novo ensaio
        </Text>
        <IconButton icon={X} variant="muted" accessibilityLabel="Fechar" onPress={() => router.back()} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: t.spacing.screen, paddingBottom: insets.bottom + 32, gap: 18 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 8 }}>
          <Text variant="caption" weight="semibold" color="textSecondary">
            Tipo de culto
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {[...SERVICE_TYPES, 'Outro'].map((s) => (
              <Chip key={s} label={s} selected={service === s} onPress={() => setService(s)} />
            ))}
          </View>
          {service === 'Outro' ? <TextField value={custom} onChangeText={setCustom} placeholder="Ex.: Conferência de Mulheres" /> : null}
        </View>

        <View style={{ gap: 8 }}>
          <Text variant="caption" weight="semibold" color="textSecondary">
            Data
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {days.map((d) => {
              const selected = d.toDateString() === day.toDateString();
              return (
                <Pressable
                  key={d.toISOString()}
                  onPress={() => setDay(d)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={{ width: 58, paddingVertical: 10, borderRadius: t.radii.md, alignItems: 'center', backgroundColor: selected ? t.colors.primary : t.colors.surface, ...t.shadows.soft }}
                >
                  <Text variant="caption" color={selected ? '#FFFFFF' : t.colors.textSecondary}>
                    {formatWeekdayShort(d)}
                  </Text>
                  <Text variant="h3" color={selected ? '#FFFFFF' : t.colors.text}>
                    {formatDay(d)}
                  </Text>
                  <Text variant="caption" color={selected ? '#FFFFFF' : t.colors.textMuted}>
                    {formatMonthShort(d).toLowerCase()}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <TextField label="Início" value={start} onChangeText={setStart} placeholder="19:30" keyboardType="numbers-and-punctuation" maxLength={5} />
          </View>
          <View style={{ flex: 1 }}>
            <TextField label="Término" value={end} onChangeText={setEnd} placeholder="21:30" keyboardType="numbers-and-punctuation" maxLength={5} />
          </View>
        </View>
        <TextField label="Local" value={location} onChangeText={setLocation} placeholder="Sala de Louvor" />
        <Text variant="caption" color="textMuted">
          A escala é criada com as 7 funções vagas. A equipe recebe uma notificação do novo ensaio.
        </Text>
        <Button label="Criar ensaio" icon={CalendarPlus} onPress={submit} loading={create.isPending} fullWidth size="lg" />
      </ScrollView>
    </View>
  );
}
