import React, {useEffect} from 'react';
import {Alert, AppState, Modal, NativeModules} from 'react-native';
import {PinLock} from '../../../core/components/PinLock';
import {useClipboardStore} from '../store/useClipboardStore';

export function PrivateClipboardGuard({onExit}: {onExit: () => void}) {
  const active = useClipboardStore(state => state.isPrivateMode);
  const unlocked = useClipboardStore(state => state.isVaultUnlocked);

  useEffect(() => {
    if (!active) {
      return;
    }
    NativeModules.SecureScreen.enable();
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        useClipboardStore.setState({isVaultUnlocked: false});
      }
    });
    return () => {
      subscription.remove();
      NativeModules.SecureScreen.disable();
    };
  }, [active]);

  const confirmExit = () => {
    Alert.alert('¿Salir de Clipboard?', 'Se descartarán los cambios sin guardar.', [
      {text: 'Cancelar', style: 'cancel'},
      {text: 'Salir', onPress: onExit},
    ]);
  };

  if (!active || unlocked) {
    return null;
  }
  return (
    <Modal visible statusBarTranslucent navigationBarTranslucent onRequestClose={confirmExit}>
      <PinLock
        onExit={confirmExit}
        onUnlock={() => useClipboardStore.setState({isVaultUnlocked: true})}
      />
    </Modal>
  );
}
