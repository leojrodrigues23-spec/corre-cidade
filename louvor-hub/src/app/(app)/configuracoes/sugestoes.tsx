import { CheckCircle2, Clock, Lightbulb, Rocket, Send, Trash2, XCircle, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { useAllSuggestions, useIsAppAdmin, useMySuggestions, useSuggestionActions } from '@/api';
import { StackHeader } from '@/components/navigation/StackHeader';
import { Button, Card, EmptyState, IconButton, IconTile, Screen, SectionHeader, SegmentedTabs, Sheet, Text, TextField } from '@/components/ui';
import { Alert } from '@/lib/alert';
import { formatTimeAgo } from '@/lib/format';
import { useNow } from '@/lib/useNow';
import type { FeatureSuggestion, SuggestionStatus } from '@/types/models';
import { accents, useTheme, type AccentName } from '@/theme';

const STATUS: Record<SuggestionStatus, { label: string; icon: LucideIcon; accent: AccentName }> = {
  new: { label: 'Recebida', icon: Clock, accent: 'slate' },
  planned: { label: 'Nos planos', icon: Rocket, accent: 'blue' },
  done: { label: 'Adicionada ao app', icon: CheckCircle2, accent: 'green' },
  declined: { label: 'Não por agora', icon: XCircle, accent: 'orange' },
};

function StatusTag({ status }: { status: SuggestionStatus }) {
  const t = useTheme();
  const s = STATUS[status];
  const Icon = s.icon;
  const a = accents[s.accent];
  const fg = a.fg;
  const bg = t.scheme === 'dark' ? `${a.fg}26` : a.bg;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: bg }}>
      <Icon size={13} color={fg} />
      <Text variant="caption" weight="bold" color={fg}>
        {s.label}
      </Text>
    </View>
  );
}

function SuggestionCard({ s, now, footer, onDelete }: { s: FeatureSuggestion; now: number; footer?: React.ReactNode; onDelete?: () => void }) {
  return (
    <Card padding={14} style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text variant="bodySemibold" weight="bold">
            {s.title}
          </Text>
          <StatusTag status={s.status} />
        </View>
        {onDelete ? <IconButton icon={Trash2} size={36} accessibilityLabel="Apagar sugestão" onPress={onDelete} /> : null}
      </View>
      {s.details ? (
        <Text variant="caption" color="textSecondary">
          {s.details}
        </Text>
      ) : null}
      {s.adminNote ? (
        <Text variant="caption" color="textSecondary" style={{ fontStyle: 'italic' }}>
          Resposta: {s.adminNote}
        </Text>
      ) : null}
      <Text variant="caption" color="textMuted">
        {s.authorName ? `${s.authorName}${s.church ? ` · ${s.church}` : ''} · ` : ''}
        {formatTimeAgo(s.createdAt, now)}
      </Text>
      {footer}
    </Card>
  );
}

/** Admin do app: responder e adotar sugestões de todas as igrejas. */
function AdminList() {
  const now = useNow();
  const all = useAllSuggestions(true);
  const actions = useSuggestionActions();
  const [adopting, setAdopting] = useState<FeatureSuggestion | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const items = all.data ?? [];

  const open = (s: FeatureSuggestion) => {
    setAdopting(s);
    setTitle(s.title);
    setBody(s.details ?? '');
  };

  if (all.isLoading) return <Text color="textMuted">Carregando…</Text>;
  if (!items.length) return <EmptyState icon={Lightbulb} title="Nenhuma sugestão ainda" message="Quando alguém enviar uma ideia, ela aparece aqui." />;

  return (
    <View style={{ gap: 10 }}>
      {items.map((s) => (
        <SuggestionCard
          key={s.id}
          s={s}
          now={now}
          footer={
            s.status === 'done' ? null : (
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                {s.status !== 'planned' ? <Button label="Nos planos" size="sm" variant="soft" onPress={() => actions.setStatus.mutate({ id: s.id, status: 'planned' })} /> : null}
                <Button label="Adicionada" size="sm" icon={CheckCircle2} onPress={() => open(s)} />
                {s.status !== 'declined' ? (
                  <Button
                    label="Não por agora"
                    size="sm"
                    variant="muted"
                    onPress={() =>
                      Alert.alert('Não fazer agora?', 'A pessoa recebe um aviso agradecendo a sugestão.', [
                        { text: 'Cancelar', style: 'cancel' },
                        { text: 'Confirmar', onPress: () => actions.setStatus.mutate({ id: s.id, status: 'declined' }) },
                      ])
                    }
                  />
                ) : null}
              </View>
            )
          }
        />
      ))}

      <Sheet visible={!!adopting} onClose={() => setAdopting(null)} title="Publicar como novidade">
        <View style={{ gap: 12 }}>
          <Text variant="caption" color="textSecondary">
            Aparece para todos em Novidades do app, e quem sugeriu recebe um aviso.
          </Text>
          <TextField label="Título da novidade" value={title} onChangeText={setTitle} maxLength={120} />
          <TextField label="O que mudou" value={body} onChangeText={setBody} multiline maxLength={2000} style={{ minHeight: 90 }} />
          <Button
            label="Publicar novidade"
            icon={Rocket}
            fullWidth
            loading={actions.adopt.isPending}
            disabled={title.trim().length < 3 || body.trim().length < 3}
            onPress={() => adopting && actions.adopt.mutate({ id: adopting.id, title, body }, { onSuccess: () => setAdopting(null) })}
          />
        </View>
      </Sheet>
    </View>
  );
}

/** Perfil → Sugerir uma função. */
export default function SuggestionsScreen() {
  const now = useNow();
  const mine = useMySuggestions();
  const admin = useIsAppAdmin();
  const actions = useSuggestionActions();
  const [tab, setTab] = useState<'mine' | 'all'>('mine');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');

  const send = () =>
    actions.create.mutate(
      { title, details: details || null },
      {
        onSuccess: () => {
          setTitle('');
          setDetails('');
          Alert.alert('Obrigado pela ideia! 💡', 'Você recebe um aviso quando ela entrar nos planos ou for adicionada ao app.');
        },
      },
    );

  return (
    <Screen>
      <StackHeader title="Sugerir uma função" />
      {admin.data ? (
        <SegmentedTabs
          variant="light"
          value={tab}
          onChange={setTab}
          tabs={[
            { key: 'mine', label: 'Sugerir' },
            { key: 'all', label: 'Todas (admin)' },
          ]}
          style={{ marginBottom: 16 }}
        />
      ) : null}

      {tab === 'all' && admin.data ? (
        <AdminList />
      ) : (
        <>
          <Card style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <IconTile icon={Lightbulb} accent="amber" size={44} />
              <Text variant="subtitle" color="textSecondary" style={{ flex: 1 }}>
                O que ajudaria a sua equipe? Quando a ideia entrar no app, ela aparece em Novidades.
              </Text>
            </View>
            <TextField label="Sua ideia" value={title} onChangeText={setTitle} placeholder="Ex.: Metrônomo durante o ensaio" maxLength={120} />
            <TextField
              label="Detalhes (opcional)"
              value={details}
              onChangeText={setDetails}
              placeholder="Como funcionaria? Em que momento ajudaria?"
              multiline
              maxLength={2000}
              style={{ minHeight: 90 }}
            />
            <Button label="Enviar sugestão" icon={Send} fullWidth loading={actions.create.isPending} disabled={title.trim().length < 3} onPress={send} />
          </Card>

          <SectionHeader variant="overline" title="Minhas sugestões" style={{ marginTop: 24, marginBottom: 8, marginLeft: 4 }} />
          {mine.data?.length ? (
            <View style={{ gap: 10 }}>
              {mine.data.map((s) => (
                <SuggestionCard
                  key={s.id}
                  s={s}
                  now={now}
                  onDelete={
                    s.status === 'new'
                      ? () =>
                          Alert.alert('Apagar sugestão?', s.title, [
                            { text: 'Cancelar', style: 'cancel' },
                            { text: 'Apagar', style: 'destructive', onPress: () => actions.remove.mutate(s.id) },
                          ])
                      : undefined
                  }
                />
              ))}
            </View>
          ) : (
            <Text variant="caption" color="textMuted" style={{ marginLeft: 4 }}>
              {mine.isLoading ? 'Carregando…' : 'Você ainda não enviou sugestões.'}
            </Text>
          )}
        </>
      )}
    </Screen>
  );
}
