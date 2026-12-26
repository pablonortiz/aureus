import {Alert, Clipboard, NativeModules, Platform, ToastAndroid} from 'react-native';

export async function copyText(text: string, sensitive = false) {
  try {
    if (sensitive && Platform.OS === 'android') {
      await NativeModules.SensitiveClipboard.copy(text);
    } else {
      Clipboard.setString(text);
    }
    if (Platform.OS === 'android' && Number(Platform.Version) < 33) {
      ToastAndroid.show('Copiado', ToastAndroid.SHORT);
    }
  } catch {
    Alert.alert('No se pudo copiar', 'Volvé a intentarlo.');
  }
}
