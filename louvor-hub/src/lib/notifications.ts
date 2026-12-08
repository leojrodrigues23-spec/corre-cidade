import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { EAS_PROJECT_ID } from './env';

// Mostra o aviso mesmo com o app aberto
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: true }),
  });
}

export async function ensureChannels() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('ensaios', {
    name: 'Ensaios, escala e lembretes',
    importance: AndroidImportance.HIGH,
    lightColor: '#7C3AED',
    vibrationPattern: [0, 250, 200, 250],
  });
  await Notifications.setNotificationChannelAsync('chat', {
    name: 'Mensagens do chat',
    importance: AndroidImportance.DEFAULT,
    lightColor: '#7C3AED',
  });
}

export type PushRegistration =
  | { status: 'granted'; token: string }
  | { status: 'denied' }
  /** simulador, web, Expo Go no Android ou projeto sem EAS projectId */
  | { status: 'unavailable'; reason: string };

export async function askPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

export async function registerForPushAsync(): Promise<PushRegistration> {
  if (Platform.OS === 'web') return { status: 'unavailable', reason: 'Notificações push não funcionam na versão web.' };
  if (!Device.isDevice) return { status: 'unavailable', reason: 'Use um aparelho de verdade para receber push.' };
  await ensureChannels();
  if (!(await askPermission())) return { status: 'denied' };
  const projectId =
    (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ?? Constants.easConfig?.projectId ?? EAS_PROJECT_ID;
  if (!projectId) return { status: 'unavailable', reason: 'Configure EXPO_PUBLIC_EAS_PROJECT_ID para receber push.' };
  try {
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    return { status: 'granted', token: data };
  } catch {
    return { status: 'unavailable', reason: 'Push remoto exige um development build (não funciona no Expo Go do Android).' };
  }
}

/** Notificação local de teste (funciona inclusive no Expo Go). */
export async function sendTestNotification() {
  await ensureChannels();
  if (!(await askPermission())) return false;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Lembrete: Ensaio · Culto de Domingo',
      body: 'Sáb às 19:30 · Sala de Louvor · Toque para ver o setlist.',
      data: { url: '/ensaio/r-domingo' },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 3, channelId: 'ensaios' },
  });
  return true;
}

export const notificationUrl = (n: Notifications.Notification | undefined | null): string | null => {
  const url = n?.request.content.data?.url;
  return typeof url === 'string' && url.startsWith('/') ? url : null;
};
