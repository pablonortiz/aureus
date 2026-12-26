import {Alert, AppState} from 'react-native';
import {launchCamera} from 'react-native-image-picker';
import {useGalleryStore} from '../store/useGalleryStore';

async function pickFiles() {
  const removed = await useGalleryStore.getState().importFromPicker();
  if (!removed) {
    Alert.alert(
      'Importación completada',
      'Los originales siguen en el dispositivo. Verificá las copias antes de borrarlos.',
    );
  }
}

async function takePhoto() {
  const result = await launchCamera({mediaType: 'photo', saveToPhotos: false});
  if (result.errorCode) {
    throw new Error('No se pudo abrir la cámara. Revisá los permisos.');
  }
  if (result.assets?.length) {
    await useGalleryStore.getState().importFromCamera(result.assets);
  }
}

export async function importMedia(source: 'picker' | 'camera') {
  if (useGalleryStore.getState().importing) {
    return;
  }
  useGalleryStore.setState({importing: true});
  try {
    await (source === 'picker' ? pickFiles() : takePhoto());
  } catch (error) {
    useGalleryStore.setState({importToast: null});
    Alert.alert(
      'Revisá la importación',
      error instanceof Error ? error.message : 'No se completó la importación.',
    );
  } finally {
    useGalleryStore.setState({importing: false});
    if (AppState.currentState !== 'active') {
      useGalleryStore.getState().lock();
    }
  }
}
