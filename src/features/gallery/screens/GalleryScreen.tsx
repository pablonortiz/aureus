import React, {useEffect} from 'react';
import {AppState, NativeModules} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {PinLock} from '../../../core/components';
import {useGalleryStore} from '../store/useGalleryStore';
import {LibraryView} from '../components/LibraryView';

export function GalleryScreen() {
  const navigation = useNavigation();
  const unlocked = useGalleryStore(state => state.isUnlocked);
  const lock = useGalleryStore(state => state.lock);

  useEffect(() => {
    NativeModules.SecureScreen.enable();
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active' && !useGalleryStore.getState().importing) lock();
    });
    return () => {
      subscription.remove();
      lock();
      NativeModules.SecureScreen.disable();
    };
  }, [lock]);

  if (!unlocked)
    return (
      <PinLock
        onExit={() => navigation.goBack()}
        onUnlock={() => useGalleryStore.setState({isUnlocked: true})}
      />
    );
  return <LibraryView />;
}
