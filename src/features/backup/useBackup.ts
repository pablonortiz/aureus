import {useEffect, useState} from 'react';
import {Alert, AppState, BackHandler, NativeModules} from 'react-native';
import {backupNeedsPin, snapshotDatabase} from '../../core/database/beforeUpdate';

export function useBackup(onExit: () => void) {
  const [protectedByPin] = useState(backupNeedsPin);
  const [unlocked, setUnlocked] = useState(!protectedByPin);
  const [key, setKey] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [issues, setIssues] = useState<number | null>(null);
  useEffect(() => {
    NativeModules.SecureScreen.enable();
    return () => NativeModules.SecureScreen.disable();
  }, []);

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!busy) onExit();
      return true;
    });
    const background = AppState.addEventListener('change', state => {
      if (state !== 'active' && protectedByPin) setUnlocked(false);
    });
    return () => {
      back.remove();
      background.remove();
    };
  }, [busy, onExit, protectedByPin]);

  useEffect(() => {
    if (unlocked && !key && issues === null) {
      NativeModules.LocalBackup.generateKey()
        .then(setKey)
        .catch(() => {
          Alert.alert('No se pudo crear la clave. Volvé a intentarlo.');
        });
    }
  }, [unlocked, key, issues]);

  async function create() {
    if (busy || !key || !saved) return;
    setBusy(true);
    try {
      const path = await NativeModules.LocalBackup.choose();
      if (!path) return;
      await snapshotDatabase(path);
      const count = await NativeModules.LocalBackup.write(key);
      setIssues(count);
      setKey('');
    } catch {
      Alert.alert(
        'No se pudo verificar la copia',
        'No uses el ZIP de este intento. Tus datos de Aureus siguen en su lugar. Revisá el espacio disponible y elegí otro destino.',
      );
    } finally {
      await NativeModules.LocalBackup.discard();
      setBusy(false);
    }
  }

  return {
    key,
    saved,
    setSaved,
    busy,
    issues,
    create,
    unlocked,
    unlock: () => setUnlocked(true),
  };
}
