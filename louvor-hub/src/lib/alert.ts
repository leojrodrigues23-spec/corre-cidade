import { Alert as RNAlert, Platform, type AlertButton } from 'react-native';

/**
 * Mesmo uso do Alert do React Native, mas que também funciona no navegador (PWA),
 * onde o Alert nativo não faz nada: usa window.alert / window.confirm.
 */
export const Alert = {
  alert(title: string, message?: string, buttons?: AlertButton[]) {
    if (Platform.OS !== 'web') {
      RNAlert.alert(title, message, buttons);
      return;
    }
    const text = message ? `${title}\n\n${message}` : title;
    const actions = (buttons ?? []).filter((b) => b.style !== 'cancel');
    const cancel = (buttons ?? []).find((b) => b.style === 'cancel');
    if (!buttons || buttons.length <= 1) {
      window.alert(text);
      buttons?.[0]?.onPress?.();
      return;
    }
    // Com escolha: OK confirma a ação principal (a última que não é "cancelar")
    if (window.confirm(text)) actions[actions.length - 1]?.onPress?.();
    else cancel?.onPress?.();
  },
};
