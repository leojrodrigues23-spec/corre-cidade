import { useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { api, qk } from '@/api';
import { registerForPushAsync } from '@/lib/notifications';
import { usePreferences } from '@/store/preferences';

import { useNotificationTaps } from './useNotificationTaps';
import { Alert } from '@/lib/alert';

let hydrating = false;

/**
 * Área logada: sincroniza preferências de notificação com o servidor,
 * registra o aparelho para push e abre a tela certa ao tocar no aviso.
 */
export function useAppNotifications() {
  const qc = useQueryClient();
  const wantsPush = usePreferences((s) => s.rehearsalNotifications || s.chatNotifications);

  // 1) preferências do servidor → app
  useEffect(() => {
    api
      .getNotificationSettings()
      .then((s) => {
        hydrating = true;
        usePreferences.getState().hydrateNotificationSettings(s);
        hydrating = false;
      })
      .catch(() => {});
  }, []);

  // 2) mudanças no app → servidor
  useEffect(
    () =>
      usePreferences.subscribe((s, prev) => {
        if (hydrating) return;
        const patch: Record<string, unknown> = {};
        if (s.rehearsalNotifications !== prev.rehearsalNotifications) patch.rehearsalNotifications = s.rehearsalNotifications;
        if (s.chatNotifications !== prev.chatNotifications) patch.chatNotifications = s.chatNotifications;
        if (s.reminderMinutes !== prev.reminderMinutes) patch.reminderMinutes = s.reminderMinutes;
        if (Object.keys(patch).length) {
          api.updateNotificationSettings(patch).catch((e: Error) => Alert.alert('Preferência não salva', e.message));
        }
      }),
    [],
  );

  // 3) registra o aparelho para push (só com Supabase)
  useEffect(() => {
    if (api.kind !== 'supabase' || !wantsPush || Platform.OS === 'web') return;
    let cancelled = false;
    registerForPushAsync().then(async (r) => {
      if (cancelled || r.status !== 'granted') return;
      if (usePreferences.getState().pushToken !== r.token) {
        await api.savePushToken(r.token, Platform.OS === 'ios' ? 'ios' : 'android').catch(() => {});
        usePreferences.getState().setPushToken(r.token);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [wantsPush]);

  // 4) aviso recebido com o app aberto → atualiza listas
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationReceivedListener(() => {
      qc.invalidateQueries({ queryKey: qk.notifications });
      qc.invalidateQueries({ queryKey: ['unread'] });
    });
    return () => sub.remove();
  }, [qc]);

  // 5) toque no aviso → abre a tela
  useNotificationTaps();
}
