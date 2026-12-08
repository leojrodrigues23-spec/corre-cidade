import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Link2, Mail, MessageCircle, Share2, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { useMe, usePendingMemberActions, usePendingMembers } from '@/api';
import { StackHeader } from '@/components/navigation/StackHeader';
import { Button, Card, Chip, EmptyState, Screen, SectionHeader, SegmentedTabs, Text, TextField } from '@/components/ui';
import { Alert } from '@/lib/alert';
import { formatTimeAgo } from '@/lib/format';
import { inviteLink } from '@/lib/links';
import { formatPhone, isValidEmail, isValidPhone, sendByEmail, sendByWhatsApp, shareInvite } from '@/lib/personalInvite';
import { canManage, INSTRUMENTS, MEMBER_ROLE_LABEL } from '@/lib/roles';
import { useNow } from '@/lib/useNow';
import type { MemberRole, PendingMember } from '@/types/models';

const TITLE_SUGGESTIONS = ['Ministro', 'Back vocal', 'Violão', 'Guitarra', 'Contrabaixo', 'Teclado', 'Bateria'];

type Form = { name: string; title: string; role: MemberRole; instruments: string[]; email: string; phone: string };
const toForm = (p?: PendingMember): Form => ({
  name: p?.name ?? '',
  title: p?.title ?? '',
  role: p?.role ?? 'member',
  instruments: p?.instruments ?? [],
  email: p?.email ?? '',
  phone: formatPhone(p?.phone ?? null),
});

function Editor({ existing }: { existing?: PendingMember }) {
  const me = useMe();
  const now = useNow();
  const ministry = me.ministry;
  const isAdmin = me.role === 'admin';
  const actions = usePendingMemberActions(ministry.id);
  const [form, setForm] = useState<Form>(() => toForm(existing));
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const toggle = (i: string) => set('instruments', form.instruments.includes(i) ? form.instruments.filter((x) => x !== i) : [...form.instruments, i]);

  const emailError = form.email.trim() && !isValidEmail(form.email) ? 'E-mail incompleto' : null;
  const phoneError = form.phone.trim() && !isValidPhone(form.phone) ? 'Coloque o DDD e o número' : null;
  const valid = form.name.trim().length > 0 && !emailError && !phoneError;
  const saving = actions.add.isPending || actions.update.isPending;

  const input = () => ({
    name: form.name,
    title: form.title || null,
    role: form.role,
    instruments: form.instruments,
    email: form.email || null,
    phone: form.phone || null,
  });

  const save = (after?: 'another') => {
    if (!valid) return;
    if (existing) {
      actions.update.mutate({ id: existing.id, patch: input() }, { onSuccess: () => router.back() });
    } else {
      actions.add.mutate(input(), {
        onSuccess: (created) => {
          if (after === 'another') {
            setForm(toForm());
            Alert.alert(`${created.name} cadastrado(a)`, 'Agora cadastre o próximo.');
          } else {
            router.replace({ pathname: '/configuracoes/integrante/[id]', params: { id: created.id } });
          }
        },
      });
    }
  };

  // Para enviar o convite, usa o que está na tela (salva antes, se mudou algo)
  const dirty = !!existing && JSON.stringify(toForm(existing)) !== JSON.stringify(form);
  const withSaved = async (fn: (p: PendingMember) => Promise<void>) => {
    if (!existing) return;
    if (dirty) {
      if (!valid) return;
      await actions.update.mutateAsync({ id: existing.id, patch: input() });
    }
    const p: PendingMember = { ...existing, email: form.email.trim().toLowerCase() || null, phone: normalizePhone(form.phone) };
    await fn(p);
    actions.markSent.mutate(existing.id);
  };

  const remove = () =>
    existing &&
    Alert.alert(`Remover ${existing.name}?`, 'O convite individual dessa pessoa para de funcionar.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Remover', style: 'destructive', onPress: () => actions.remove.mutate(existing.id, { onSuccess: () => router.back() }) },
    ]);

  const roles: MemberRole[] = isAdmin ? ['member', 'leader', 'admin'] : ['member', 'leader'];

  return (
    <Screen>
      <StackHeader title={existing ? existing.name : 'Novo integrante'} />

      <View style={{ gap: 14 }}>
        <TextField label="Nome" value={form.name} onChangeText={(v) => set('name', v)} placeholder="Ex.: Rita Souza" maxLength={80} autoCapitalize="words" autoFocus={!existing} />

        <View style={{ gap: 8 }}>
          <TextField label="Função na equipe" value={form.title} onChangeText={(v) => set('title', v)} placeholder="Ex.: Back vocal" maxLength={60} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {TITLE_SUGGESTIONS.map((s) => (
              <Chip key={s} label={s} selected={form.title === s} onPress={() => set('title', form.title === s ? '' : s)} />
            ))}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Text variant="caption" weight="bold" color="textSecondary">
            Instrumentos (usados para sugerir na escala)
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {INSTRUMENTS.map((i) => (
              <Chip key={i} label={i} selected={form.instruments.includes(i)} onPress={() => toggle(i)} />
            ))}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Text variant="caption" weight="bold" color="textSecondary">
            Papel no app
          </Text>
          <SegmentedTabs variant="light" value={form.role} onChange={(r) => set('role', r)} tabs={roles.map((r) => ({ key: r, label: MEMBER_ROLE_LABEL[r] }))} />
          <Text variant="caption" color="textMuted">
            {form.role === 'admin'
              ? 'Administrador: tudo do líder e também muda permissões e regras de entrada.'
              : form.role === 'leader'
                ? 'Líder: cria ensaios, monta setlist e escala e edita cifras.'
                : 'Membro: confirma presença, vê as cifras e usa o chat.'}
          </Text>
        </View>

        <SectionHeader variant="overline" title="Contato para o convite" style={{ marginTop: 6, marginLeft: 4 }} />
        <TextField
          label="E-mail"
          value={form.email}
          onChangeText={(v) => set('email', v)}
          placeholder="nome@exemplo.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          error={emailError}
          hint="Se a pessoa criar a conta com este e-mail, ela entra na equipe sozinha."
        />
        <TextField
          label="WhatsApp"
          value={form.phone}
          onChangeText={(v) => set('phone', v)}
          placeholder="(11) 99999-0000"
          keyboardType="phone-pad"
          error={phoneError}
        />
      </View>

      {existing ? (
        <Card style={{ gap: 10, marginTop: 20 }}>
          <Text variant="bodySemibold" weight="bold">
            Enviar convite para {existing.name.split(' ')[0]}
          </Text>
          <Text variant="caption" color="textSecondary">
            {existing.invitedAt ? `Último envio ${formatTimeAgo(existing.invitedAt, now)}. ` : ''}O link é só dessa pessoa e funciona uma vez.
          </Text>
          <Button
            label={form.phone && !phoneError ? `WhatsApp ${form.phone}` : 'Enviar pelo WhatsApp'}
            icon={MessageCircle}
            fullWidth
            disabled={!!phoneError}
            onPress={() => withSaved((p) => sendByWhatsApp(p, ministry))}
          />
          <Button
            label={form.email && !emailError ? `E-mail ${form.email.trim()}` : 'Enviar por e-mail'}
            icon={Mail}
            variant="soft"
            fullWidth
            disabled={!form.email.trim() || !!emailError}
            onPress={() => withSaved((p) => sendByEmail(p, ministry))}
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Outro app" icon={Share2} variant="muted" size="sm" style={{ flex: 1 }} onPress={() => withSaved((p) => shareInvite(p, ministry))} />
            <Button
              label="Copiar link"
              icon={Link2}
              variant="muted"
              size="sm"
              style={{ flex: 1 }}
              onPress={async () => {
                await Clipboard.setStringAsync(inviteLink(existing.token));
                actions.markSent.mutate(existing.id);
                Alert.alert('Link copiado', inviteLink(existing.token));
              }}
            />
          </View>
        </Card>
      ) : null}

      <View style={{ gap: 10, marginTop: 20 }}>
        <Button label={existing ? 'Salvar' : 'Salvar e enviar convite'} icon={Check} fullWidth loading={saving} disabled={!valid || (!!existing && !dirty)} onPress={() => save()} />
        {!existing ? <Button label="Salvar e cadastrar outro" variant="soft" fullWidth disabled={!valid || saving} onPress={() => save('another')} /> : null}
        {existing ? <Button label="Remover da lista" icon={Trash2} variant="danger" fullWidth onPress={remove} /> : null}
      </View>
    </Screen>
  );
}

function normalizePhone(v: string) {
  const d = v.replace(/\D/g, '');
  if (!d) return null;
  return d.length === 10 || d.length === 11 ? `55${d}` : d;
}

/** Perfil → Integrantes → (novo ou um integrante que ainda não entrou). */
export default function PendingMemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const pending = usePendingMembers(me.ministry.id, canManage(me.role));
  if (!canManage(me.role)) {
    return (
      <Screen>
        <StackHeader title="Integrante" />
        <EmptyState icon={Check} title="Somente líderes" message="Peça a um líder para cadastrar integrantes." />
      </Screen>
    );
  }
  if (id === 'novo') return <Editor key="novo" />;
  const existing = pending.data?.find((p) => p.id === id);
  if (!existing) {
    return (
      <Screen>
        <StackHeader title="Integrante" />
        <Text color="textMuted">{pending.isLoading ? 'Carregando…' : 'Essa pessoa já entrou no app ou foi removida da lista.'}</Text>
      </Screen>
    );
  }
  return <Editor key={existing.id} existing={existing} />;
}
