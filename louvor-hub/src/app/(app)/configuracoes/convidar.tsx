import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { Check, Copy, Link2, RefreshCw, Share2, ShieldCheck, UserCheck, Users, X, Zap, type LucideIcon } from 'lucide-react-native';
import { Pressable, Share, View } from 'react-native';

import { useJoinRequests, useMe, useMinistrySettings, useRespondJoinRequest } from '@/api';
import { StackHeader } from '@/components/navigation/StackHeader';
import { Avatar, Button, Card, HeroCard, IconTile, Screen, SectionHeader, Text } from '@/components/ui';
import { Alert } from '@/lib/alert';
import { formatTimeAgo } from '@/lib/format';
import { inviteLink } from '@/lib/links';
import { canManage } from '@/lib/roles';
import { useNow } from '@/lib/useNow';
import type { JoinRequest, Profile } from '@/types/models';
import { useTheme } from '@/theme';

const asProfile = (r: JoinRequest): Profile => ({
  id: r.profileId,
  fullName: r.fullName,
  displayName: r.fullName,
  avatarUrl: r.avatarUrl,
  color: 'blue',
  title: null,
});

function ModeOption({ icon, title, subtitle, selected, disabled, onPress }: { icon: LucideIcon; title: string; subtitle: string; selected: boolean; disabled: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || selected}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      style={{
        flexDirection: 'row',
        gap: 12,
        alignItems: 'center',
        padding: 14,
        borderRadius: t.radii.lg,
        borderWidth: 2,
        borderColor: selected ? t.colors.primary : t.colors.border,
        backgroundColor: selected ? t.colors.primarySoft : t.colors.surface,
        opacity: disabled && !selected ? 0.6 : 1,
      }}
    >
      <IconTile icon={icon} accent={selected ? 'purple' : 'slate'} size={40} />
      <View style={{ flex: 1 }}>
        <Text variant="bodySemibold" weight="bold">
          {title}
        </Text>
        <Text variant="caption" color="textSecondary">
          {subtitle}
        </Text>
      </View>
      {selected ? <Check size={20} color={t.colors.primary} /> : null}
    </Pressable>
  );
}

export default function InviteScreen() {
  const me = useMe();
  const now = useNow();
  const ministry = me.ministry;
  const isAdmin = me.role === 'admin';
  const leader = canManage(me.role);
  const settings = useMinistrySettings(ministry.id);
  const requests = useJoinRequests(ministry.id, leader);
  const respond = useRespondJoinRequest(ministry.id);

  const code = ministry.inviteCode;
  const link = inviteLink(code);
  const message = `Você foi convidado(a) para o ${ministry.name} da ${ministry.church} no Louvor Hub! 🎶\n\nToque no link para entrar na equipe:\n${link}\n\n(Se pedir, o código é ${code})`;

  const setApproval = (value: boolean) => {
    if (!isAdmin) return Alert.alert('Somente administradores', 'Peça a um administrador do ministério para mudar essa opção.');
    settings.setApproval.mutate(value);
  };

  const rotate = () =>
    Alert.alert('Gerar novo link?', 'O link e o código atuais param de funcionar. Quem já está na equipe continua normalmente.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Gerar novo', style: 'destructive', onPress: () => settings.rotateCode.mutate() },
    ]);

  const pending = requests.data ?? [];

  return (
    <Screen>
      <StackHeader title="Convidar membros" />
      <HeroCard>
        <Text variant="overline" color="#DDD6FE">
          LINK DE CONVITE
        </Text>
        <Text style={{ fontFamily: 'Inter_800ExtraBold', fontSize: 28, letterSpacing: 2, marginTop: 8 }} color="#FFFFFF" selectable>
          {code}
        </Text>
        <Text variant="subtitle" color="rgba(255,255,255,0.75)" style={{ marginTop: 6 }}>
          Mande o link pelo WhatsApp. A pessoa toca, cria a conta (ou entra com Google) e cai direto no {ministry.shortName} como integrante.
        </Text>
      </HeroCard>

      <View style={{ gap: 10, marginTop: 18 }}>
        <Button label="Compartilhar convite" icon={Share2} onPress={() => Share.share({ message })} fullWidth />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button
            label="Copiar link"
            icon={Link2}
            variant="soft"
            style={{ flex: 1 }}
            onPress={async () => {
              await Clipboard.setStringAsync(link);
              Alert.alert('Link copiado', link);
            }}
          />
          <Button
            label="Copiar código"
            icon={Copy}
            variant="soft"
            style={{ flex: 1 }}
            onPress={async () => {
              await Clipboard.setStringAsync(code);
              Alert.alert('Código copiado');
            }}
          />
        </View>
      </View>

      {leader ? (
        <Card padding={14} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', marginTop: 18 }}>
          <IconTile icon={Users} accent="pink" size={40} />
          <View style={{ flex: 1 }}>
            <Text variant="bodySemibold" weight="bold">
              Prefere cadastrar pelo nome?
            </Text>
            <Text variant="caption" color="textSecondary">
              Cadastre cada pessoa com a função e mande um convite individual por WhatsApp ou e-mail.
            </Text>
          </View>
          <Button label="Abrir" size="sm" variant="soft" onPress={() => router.push('/configuracoes/integrantes')} />
        </Card>
      ) : null}

      <SectionHeader variant="overline" title="Quem usa o convite" style={{ marginTop: 24, marginBottom: 8, marginLeft: 4 }} />
      <View style={{ gap: 10 }}>
        <ModeOption
          icon={Zap}
          title="Entra direto"
          subtitle="A pessoa já entra na equipe ao usar o link."
          selected={!ministry.joinRequiresApproval}
          disabled={!isAdmin || settings.setApproval.isPending}
          onPress={() => setApproval(false)}
        />
        <ModeOption
          icon={ShieldCheck}
          title="Precisa de aprovação"
          subtitle="A pessoa fica aguardando até um líder aceitar."
          selected={ministry.joinRequiresApproval}
          disabled={!isAdmin || settings.setApproval.isPending}
          onPress={() => setApproval(true)}
        />
        {!isAdmin ? (
          <Text variant="caption" color="textMuted" style={{ marginLeft: 4 }}>
            Só administradores mudam essa opção.
          </Text>
        ) : null}
      </View>

      {leader ? (
        <>
          <SectionHeader variant="overline" title={pending.length ? `Pedidos aguardando (${pending.length})` : 'Pedidos aguardando'} style={{ marginTop: 24, marginBottom: 8, marginLeft: 4 }} />
          {pending.length === 0 ? (
            <Card padding={16} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <IconTile icon={UserCheck} accent="green" size={40} />
              <Text variant="caption" color="textSecondary" style={{ flex: 1 }}>
                {requests.isLoading ? 'Carregando…' : 'Nenhum pedido no momento. Quando alguém pedir para entrar, aparece aqui e você recebe um aviso.'}
              </Text>
            </Card>
          ) : (
            <View style={{ gap: 10 }}>
              {pending.map((r) => {
                const busy = respond.isPending && respond.variables?.profileId === r.profileId;
                return (
                  <Card key={r.profileId} padding={14} style={{ gap: 12 }}>
                    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                      <Avatar profile={asProfile(r)} size={42} />
                      <View style={{ flex: 1 }}>
                        <Text variant="bodySemibold" weight="bold">
                          {r.fullName}
                        </Text>
                        <Text variant="caption" color="textSecondary">
                          Pediu para entrar · {formatTimeAgo(r.createdAt, now)}
                        </Text>
                      </View>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <Button
                        label="Recusar"
                        icon={X}
                        variant="muted"
                        size="sm"
                        style={{ flex: 1 }}
                        disabled={busy}
                        onPress={() =>
                          Alert.alert(`Recusar ${r.fullName}?`, 'A pessoa não entra na equipe. Ela pode pedir de novo pelo link.', [
                            { text: 'Cancelar', style: 'cancel' },
                            { text: 'Recusar', style: 'destructive', onPress: () => respond.mutate({ profileId: r.profileId, accept: false }) },
                          ])
                        }
                      />
                      <Button label="Aceitar" icon={Check} size="sm" style={{ flex: 1 }} loading={busy} onPress={() => respond.mutate({ profileId: r.profileId, accept: true })} />
                    </View>
                  </Card>
                );
              })}
            </View>
          )}

          <Button label="Gerar novo link" icon={RefreshCw} variant="outline" style={{ marginTop: 24 }} loading={settings.rotateCode.isPending} onPress={rotate} fullWidth />
          <Text variant="caption" color="textMuted" align="center" style={{ marginTop: 8 }}>
            Use se o link foi parar com quem não devia.
          </Text>
        </>
      ) : null}
    </Screen>
  );
}
