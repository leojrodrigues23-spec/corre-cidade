import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';

import { api } from '@/api';
import { notificationUrl } from '@/lib/notifications';

/** Ao tocar num aviso (inclusive com o app fechado), abre a tela correspondente. */
export function useNotificationTaps() {
  const last = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!last || last.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const url = notificationUrl(last.notification);
    const id = last.notification.request.content.data?.notificationId;
    if (typeof id === 'string') api.markNotificationsRead([id]).catch(() => {});
    if (url) router.push(url as never);
  }, [last]);
}
