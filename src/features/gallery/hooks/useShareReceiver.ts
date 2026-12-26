import {useEffect} from 'react';
import {Alert, NativeModules, NativeEventEmitter} from 'react-native';
import {importFiles} from '../services/importFiles';
import {vaultService, type PickedFile} from '../services/vaultService';
import {useGalleryStore} from '../store/useGalleryStore';

const {ShareReceiver} = NativeModules;

async function receive(files: (PickedFile | null)[]) {
  try {
    await vaultService.initVault();
    const removed = await importFiles(files, null);
    if (!removed) {
      Alert.alert('Importación completada', 'Los originales siguen en el dispositivo.');
    }
    const gallery = useGalleryStore.getState();
    if (gallery.isUnlocked) {
      await gallery.loadMedia();
    }
  } catch (error) {
    Alert.alert(
      'Revisá la importación',
      error instanceof Error ? error.message : 'No se completó la importación.',
    );
  } finally {
    ShareReceiver.clearShareIntent();
  }
}

export function useShareReceiver(): void {
  useEffect(() => {
    ShareReceiver.getShareIntent()
      .then((files: (PickedFile | null)[] | null) => {
        if (files?.length) {
          return receive(files);
        }
      })
      .catch(() => Alert.alert('No se pudieron importar los archivos.'));
    const emitter = new NativeEventEmitter(ShareReceiver);
    const subscription = emitter.addListener('onShareReceived', files => {
      if (files?.length) {
        receive(files);
      } else {
        Alert.alert('No se pudieron importar los archivos.');
      }
    });
    return () => subscription.remove();
  }, []);
}
