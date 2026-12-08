import { router } from 'expo-router';
import { ChevronLeft, Eye, FileText } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { SongInput } from '@/api';
import { Button, Card, Chip, IconButton, SegmentedTabs, Text, TextField, KeyboardAware } from '@/components/ui';
import { parseChordPro } from '@/lib/chords/chordpro';
import { allKeys, normalizeKey } from '@/lib/chords/transpose';
import { usePreferences } from '@/store/preferences';
import type { Song, SongCategory } from '@/types/models';
import { useTheme } from '@/theme';

import { ChordSheetView } from './ChordSheetView';
import { Alert } from '@/lib/alert';

const CATEGORIES: SongCategory[] = ['Adoração', 'Celebração', 'Ministração', 'Natal', 'Ceia'];

const TEMPLATE = `{c: Intro}
[G] [D] [Em] [C]

{start_of_verse: Verso 1}
[G]Escreva a letra e coloque o a[D]corde
[Em]entre colchetes antes da sí[C]laba
{end_of_verse}

{start_of_chorus: Refrão}
[C]Refrão [D]aqui
{end_of_chorus}`;

const SNIPPETS = [
  { label: '[ ]', insert: '[]' },
  { label: '+ Intro', insert: '\n{c: Intro}\n' },
  { label: '+ Verso', insert: '\n{start_of_verse: Verso}\n\n{end_of_verse}\n' },
  { label: '+ Refrão', insert: '\n{start_of_chorus: Refrão}\n\n{end_of_chorus}\n' },
  { label: '+ Ponte', insert: '\n{start_of_bridge: Ponte}\n\n{end_of_bridge}\n' },
];

type Props = { initial?: Song; title: string; saving?: boolean; onSave: (input: SongInput) => void };

export function SongEditor({ initial, title, saving, onSave }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const notation = usePreferences((s) => s.chordNotation);
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [form, setForm] = useState({
    title: initial?.title ?? '',
    artist: initial?.artist ?? '',
    key: initial?.key ?? 'G',
    originalKey: initial?.originalKey ?? '',
    bpm: initial?.bpm ? String(initial.bpm) : '',
    capo: initial?.capo ? String(initial.capo) : '',
    category: (initial?.category ?? 'Adoração') as SongCategory,
    youtubeUrl: initial?.youtubeUrl ?? '',
    chartUrl: initial?.chartUrl ?? '',
    chordpro: initial?.chordpro ?? TEMPLATE,
  });
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const preview = useMemo(() => parseChordPro(form.chordpro), [form.chordpro]);

  const insert = (text: string) => {
    const { start, end } = selection;
    set('chordpro', form.chordpro.slice(0, start) + text + form.chordpro.slice(end));
  };

  const submit = () => {
    const e: Record<string, string> = {};
    if (!form.title.trim()) e.title = 'Informe o título da música.';
    if (!form.artist.trim()) e.artist = 'Informe o artista ou ministério.';
    if (form.originalKey && !normalizeKey(form.originalKey)) e.originalKey = 'Tom inválido. Ex.: G, Bb, F#m.';
    if (form.bpm && !/^\d{2,3}$/.test(form.bpm)) e.bpm = 'BPM deve ser um número.';
    if (form.youtubeUrl && !/^https?:\/\//.test(form.youtubeUrl)) e.youtubeUrl = 'Use um link completo (https://…).';
    if (form.chartUrl && !/^https?:\/\//.test(form.chartUrl)) e.chartUrl = 'Use um link completo (https://…).';
    setErrors(e);
    if (Object.keys(e).length) {
      Alert.alert('Confira os campos', Object.values(e)[0]);
      return;
    }
    // garante que o {key:} da cifra acompanhe o tom selecionado
    const body = /\{\s*key\s*:/i.test(form.chordpro)
      ? form.chordpro.replace(/\{\s*key\s*:[^}]*\}/i, `{key: ${form.key}}`)
      : `{key: ${form.key}}\n${form.chordpro}`;
    onSave({
      title: form.title.trim(),
      artist: form.artist.trim(),
      key: form.key,
      originalKey: normalizeKey(form.originalKey) ?? form.key,
      bpm: form.bpm ? Number(form.bpm) : null,
      capo: form.capo ? Number(form.capo) : null,
      category: form.category,
      youtubeUrl: form.youtubeUrl.trim() || null,
      chartUrl: form.chartUrl.trim() || null,
      durationSec: initial?.durationSec ?? null,
      chordpro: body,
    });
  };

  return (
    <KeyboardAware style={{ flex: 1, backgroundColor: t.colors.background }}>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: t.spacing.screen, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconButton icon={ChevronLeft} accessibilityLabel="Voltar" onPress={() => router.back()} />
        <Text variant="h3" style={{ flex: 1 }} numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
        <Button label="Salvar" size="sm" onPress={submit} loading={saving} />
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: t.spacing.screen, paddingBottom: insets.bottom + 40, gap: 14 }} keyboardShouldPersistTaps="handled">
        <TextField label="Título" value={form.title} onChangeText={(v) => set('title', v)} placeholder="Ex.: Graça que Alcança" error={errors.title} />
        <TextField label="Artista / ministério" value={form.artist} onChangeText={(v) => set('artist', v)} placeholder="Ex.: Ministério Nova Vida" error={errors.artist} />

        <View style={{ gap: 6 }}>
          <Text variant="caption" weight="semibold" color="textSecondary">
            Tom da cifra
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {[...allKeys(false), ...allKeys(true)].map((k) => (
              <Pressable
                key={k}
                onPress={() => set('key', k)}
                accessibilityRole="button"
                accessibilityState={{ selected: form.key === k }}
                style={{
                  minWidth: 44,
                  height: 40,
                  paddingHorizontal: 8,
                  borderRadius: t.radii.sm,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: form.key === k ? t.colors.primary : t.colors.primarySoft,
                }}
              >
                <Text variant="bodySemibold" weight="bold" color={form.key === k ? '#FFFFFF' : t.colors.primary}>
                  {k}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <TextField label="Tom original" value={form.originalKey} onChangeText={(v) => set('originalKey', v)} placeholder="Bb" autoCapitalize="none" error={errors.originalKey} />
          </View>
          <View style={{ flex: 1 }}>
            <TextField label="BPM" value={form.bpm} onChangeText={(v) => set('bpm', v.replace(/\D/g, ''))} placeholder="72" keyboardType="number-pad" error={errors.bpm} />
          </View>
          <View style={{ flex: 1 }}>
            <TextField label="Capo" value={form.capo} onChangeText={(v) => set('capo', v.replace(/\D/g, ''))} placeholder="—" keyboardType="number-pad" />
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <Text variant="caption" weight="semibold" color="textSecondary">
            Categoria
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {CATEGORIES.map((c) => (
              <Chip key={c} label={c} selected={form.category === c} onPress={() => set('category', c)} />
            ))}
          </View>
        </View>

        <TextField
          label="Link do YouTube"
          value={form.youtubeUrl}
          onChangeText={(v) => set('youtubeUrl', v)}
          placeholder="https://youtube.com/watch?v=…"
          autoCapitalize="none"
          keyboardType="url"
          error={errors.youtubeUrl}
        />

        <TextField
          label="Link da cifra (opcional)"
          value={form.chartUrl}
          onChangeText={(v) => set('chartUrl', v)}
          placeholder="https://www.cifraclub.com.br/…"
          autoCapitalize="none"
          keyboardType="url"
          error={errors.chartUrl}
          hint="O botão de cifra abre esta página. Sem link, abre a busca do Cifra Club."
        />

        <SegmentedTabs
          variant="light"
          value={mode}
          onChange={setMode}
          tabs={[
            { key: 'edit', label: 'Cifra (ChordPro)', icon: FileText },
            { key: 'preview', label: 'Pré-visualizar', icon: Eye },
          ]}
        />

        {mode === 'edit' ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} keyboardShouldPersistTaps="always">
              {SNIPPETS.map((s) => (
                <Button key={s.label} label={s.label} size="sm" variant="soft" onPress={() => insert(s.insert)} />
              ))}
            </ScrollView>
            <TextField
              mono
              multiline
              value={form.chordpro}
              onChangeText={(v) => set('chordpro', v)}
              onSelectionChange={(e) => setSelection(e.nativeEvent.selection)}
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              style={{ minHeight: 320 }}
              hint="Coloque o acorde entre colchetes imediatamente antes da sílaba: [G]Tua graça [D/F#]me encon[Em]trou"
            />
          </>
        ) : (
          <Card>
            <ChordSheetView sheet={preview} notation={notation} />
          </Card>
        )}
      </ScrollView>
    </KeyboardAware>
  );
}
