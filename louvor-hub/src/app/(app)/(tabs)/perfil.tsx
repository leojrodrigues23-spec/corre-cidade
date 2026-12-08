import Constants from 'expo-constants';
import { router } from 'expo-router';
import { AudioWaveform, Bell, BellRing, Church, Clock, Eye, Guitar, HelpCircle, Lightbulb, LogOut, MessageCircle, Moon, Music, Pencil, Settings, ShieldCheck, Sparkles, Trash2, User, UserPlus, Users } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';

import { api, useAppUpdates, useJoinRequests, useMe, usePendingMembers } from '@/api';
import { Avatar, HeroCard, IconButton, ListGroup, ListRow, Screen, SectionHeader, Sheet, Switch, Text } from '@/components/ui';
import { askPermission, sendTestNotification } from '@/lib/notifications';
import { REMINDER_OPTIONS, reminderLabel } from '@/lib/reminders';
import { canManage } from '@/lib/roles';
import { usePreferences } from '@/store/preferences';
import { Alert } from '@/lib/alert';

export default function SettingsScreen() {
  const me = useMe();
  const prefs = usePreferences();
  const [sheet, setSheet] = useState<'reminder' | 'notation' | 'about' | null>(null);
  const leader = canManage(me.role);
  const joinRequests = useJoinRequests(me.ministry.id, leader);
  const pendingMembers = usePendingMembers(me.ministry.id, leader);
  const updates = useAppUpdates();
  const newest = updates.data?.[0]?.createdAt;
  const hasNews = !!newest && (!prefs.lastSeenUpdateAt || newest > prefs.lastSeenUpdateAt);

  const toggleNotif = async (on: boolean, set: (v: boolean) => void) => {
    set(on);
    if (!on || Platform.OS === 'web') return;
    if (!(await askPermission())) {
      Alert.alert('Notificações bloqueadas', 'Permita as notificações do Louvor Hub nos ajustes do aparelho.', [
        { text: 'Agora não', style: 'cancel' },
        { text: 'Abrir ajustes', onPress: () => Linking.openSettings() },
      ]);
    }
  };

  const testNotification = async () => {
    const ok = await sendTestNotification().catch(() => false);
    if (!ok) Alert.alert('Notificações bloqueadas', 'Permita as notificações nos ajustes do aparelho para testar.');
  };

  const deleteAccount = () =>
    Alert.alert(
      'Excluir sua conta?',
      'Seu perfil, suas mensagens e sua participação nos ministérios serão apagados para sempre. Isso não pode ser desfeito.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir conta',
          style: 'destructive',
          onPress: () =>
            api.kind === 'mock'
              ? Alert.alert('Modo demonstração', 'No modo demonstração não há conta para excluir.')
              : api.deleteAccount().then(
                  () => Alert.alert('Conta excluída', 'Seus dados foram apagados.'),
                  (e: Error) => Alert.alert('Não foi possível excluir', e.message),
                ),
        },
      ],
    );

  const signOut = () =>
    Alert.alert('Sair da conta', 'Você precisará entrar novamente para ver os ensaios.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: () =>
          api.kind === 'mock'
            ? Alert.alert('Modo demonstração', 'Configure o Supabase no arquivo .env para usar contas de verdade.')
            : api.signOut().catch((e: Error) => Alert.alert('Não foi possível sair', e.message)),
      },
    ]);

  return (
    <Screen bottomInset={32}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <Text variant="display" accessibilityRole="header">
          Configurações
        </Text>
        <IconButton icon={Settings} accessibilityLabel="Sobre o app" onPress={() => setSheet('about')} />
      </View>

      <HeroCard>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Avatar profile={me.profile} size={56} ring="rgba(255,255,255,0.25)" />
          <View style={{ flex: 1 }}>
            <Text variant="h3" color="#FFFFFF" numberOfLines={1}>
              {me.profile.fullName}
            </Text>
            <Text variant="subtitle" color="rgba(255,255,255,0.75)" numberOfLines={1}>
              {me.profile.title ?? 'Membro'} · {me.ministry.church}
            </Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
              {me.instruments.map((i) => (
                <View key={i} style={{ backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 3 }}>
                  <Text variant="caption" weight="semibold" color="#FFFFFF">
                    {i}
                  </Text>
                </View>
              ))}
            </View>
          </View>
          <IconButton icon={Pencil} variant="glass" accessibilityLabel="Editar perfil" onPress={() => router.push('/configuracoes/editar-perfil')} />
        </View>
      </HeroCard>

      <SectionHeader variant="overline" title="Conta" style={{ marginTop: 20, marginBottom: 8, marginLeft: 4 }} />
      <ListGroup>
        <ListRow icon={User} title="Editar perfil" onPress={() => router.push('/configuracoes/editar-perfil')} />
        <ListRow icon={Guitar} accent="blue" title="Minhas funções e instrumentos" value={String(me.instruments.length)} onPress={() => router.push('/configuracoes/funcoes')} />
        <ListRow icon={Church} accent="cyan" title="Igreja e ministério" value={me.ministry.shortName} onPress={() => router.push('/configuracoes/igreja')} />
      </ListGroup>

      <SectionHeader variant="overline" title="Preferências" style={{ marginTop: 20, marginBottom: 8, marginLeft: 4 }} />
      <ListGroup>
        <ListRow
          icon={Bell}
          accent="pink"
          title="Notificações de ensaio"
          subtitle="Novo ensaio, escala e lembretes"
          right={<Switch value={prefs.rehearsalNotifications} onValueChange={(v) => toggleNotif(v, prefs.setRehearsalNotifications)} accessibilityLabel="Notificações de ensaio" />}
        />
        <ListRow
          icon={MessageCircle}
          accent="cyan"
          title="Mensagens do chat"
          right={<Switch value={prefs.chatNotifications} onValueChange={(v) => toggleNotif(v, prefs.setChatNotifications)} accessibilityLabel="Notificações do chat" />}
        />
        <ListRow icon={Clock} accent="amber" title="Lembrete antes do ensaio" value={reminderLabel(prefs.reminderMinutes)} onPress={() => setSheet('reminder')} />
        <ListRow icon={AudioWaveform} accent="green" title="Afinador e metrônomo" subtitle="Ferramentas para afinar e treinar o tempo" onPress={() => router.push('/ferramentas')} />
        <ListRow icon={Eye} accent="pink" title="Como as músicas aparecem" subtitle="Só letra para vocal, cifra, metrônomo" onPress={() => router.push('/configuracoes/exibicao')} />
        <ListRow icon={Music} accent="green" title="Notação dos acordes" value={prefs.chordNotation === 'letters' ? 'C D E' : 'Dó Ré Mi'} onPress={() => setSheet('notation')} />
        <ListRow
          icon={Moon}
          accent="slate"
          title="Tema escuro"
          right={<Switch value={prefs.theme === 'dark'} onValueChange={(v) => prefs.setTheme(v ? 'dark' : 'light')} accessibilityLabel="Tema escuro" />}
        />
        {Platform.OS !== 'web' ? (
          <ListRow icon={BellRing} accent="purple" title="Testar notificação" subtitle="Chega em 3 segundos" onPress={testNotification} />
        ) : null}
      </ListGroup>

      <SectionHeader variant="overline" title="Ministério" style={{ marginTop: 20, marginBottom: 8, marginLeft: 4 }} />
      <ListGroup>
        <ListRow
          icon={Users}
          accent="pink"
          title="Integrantes"
          subtitle={leader ? 'Cadastre pelo nome e envie o convite' : 'Quem faz parte da equipe'}
          value={pendingMembers.data?.length ? `${pendingMembers.data.length} sem conta` : undefined}
          onPress={() => router.push('/configuracoes/integrantes')}
        />
        <ListRow icon={UserPlus} title="Convidar membros" value={joinRequests.data?.length ? `${joinRequests.data.length} pedido${joinRequests.data.length > 1 ? 's' : ''}` : undefined} onPress={() => router.push('/configuracoes/convidar')} />
        <ListRow icon={ShieldCheck} accent="blue" title="Permissões da equipe" value={leader ? undefined : 'Somente líderes'} onPress={() => router.push('/configuracoes/permissoes')} />
      </ListGroup>

      <SectionHeader variant="overline" title="Novidades e ideias" style={{ marginTop: 20, marginBottom: 8, marginLeft: 4 }} />
      <ListGroup>
        <ListRow icon={Sparkles} title="Novidades do app" subtitle="O que entrou recentemente" value={hasNews ? 'Novo' : undefined} onPress={() => router.push('/configuracoes/novidades')} />
        <ListRow icon={Lightbulb} accent="amber" title="Sugerir uma função" subtitle="Sua ideia pode entrar no app" onPress={() => router.push('/configuracoes/sugestoes')} />
      </ListGroup>

      <SectionHeader variant="overline" title="Ajuda" style={{ marginTop: 20, marginBottom: 8, marginLeft: 4 }} />
      <ListGroup>
        <ListRow icon={HelpCircle} accent="green" title="Como usar o app" subtitle="Passo a passo de cada parte" onPress={() => router.push('/configuracoes/tutorial')} />
      </ListGroup>

      <View style={{ marginTop: 20 }}>
        <ListGroup>
          <ListRow icon={LogOut} title="Sair da conta" destructive onPress={signOut} chevron={false} />
          <ListRow icon={Trash2} title="Excluir minha conta" subtitle="Apaga seu perfil, mensagens e participações" destructive onPress={deleteAccount} chevron={false} />
        </ListGroup>
      </View>

      <Sheet visible={sheet === 'reminder'} onClose={() => setSheet(null)} title="Lembrete antes do ensaio">
        <ListGroup>
          {REMINDER_OPTIONS.map((o) => (
            <ListRow
              key={o.minutes}
              title={o.label}
              value={prefs.reminderMinutes === o.minutes ? '✓' : undefined}
              onPress={() => {
                prefs.setReminderMinutes(o.minutes);
                setSheet(null);
              }}
            />
          ))}
        </ListGroup>
      </Sheet>

      <Sheet visible={sheet === 'notation'} onClose={() => setSheet(null)} title="Notação dos acordes">
        <ListGroup>
          <ListRow
            title="C D E F G A B"
            subtitle="Cifra americana (padrão)"
            value={prefs.chordNotation === 'letters' ? '✓' : undefined}
            onPress={() => {
              prefs.setChordNotation('letters');
              setSheet(null);
            }}
          />
          <ListRow
            title="Dó Ré Mi Fá Sol Lá Si"
            subtitle="Notação latina"
            value={prefs.chordNotation === 'solfege' ? '✓' : undefined}
            onPress={() => {
              prefs.setChordNotation('solfege');
              setSheet(null);
            }}
          />
        </ListGroup>
      </Sheet>

      <Sheet visible={sheet === 'about'} onClose={() => setSheet(null)} title="Louvor Hub">
        <Text variant="body" color="textSecondary">
          Versão {Constants.expoConfig?.version ?? '1.0.0'} · {api.kind === 'mock' ? 'dados de exemplo' : 'conectado ao Supabase'}
        </Text>
        <Text variant="subtitle" color="textMuted" style={{ marginTop: 8, marginBottom: 8 }}>
          Ensaios, escala, repertório, cifras e chat para equipes de louvor.
        </Text>
      </Sheet>
    </Screen>
  );
}
