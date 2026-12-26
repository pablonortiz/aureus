import React from 'react';
import {Alert} from 'react-native';
import {ActionSheet} from '../../../core/components/ActionSheet';
import {useGalleryStore} from '../store/useGalleryStore';

export function MoveSheet({
  ids,
  onClose,
  onMoved,
}: {
  ids: number[];
  onClose: () => void;
  onMoved?: () => void;
}) {
  const {folders, moveMedia} = useGalleryStore();
  const move = async (folderId: number | null) => {
    try {
      await moveMedia(ids, folderId);
      onMoved?.();
    } catch {
      Alert.alert('No se pudieron mover los archivos.');
    }
  };
  return (
    <ActionSheet
      title="Mover a un álbum"
      onClose={onClose}
      actions={[
        {title: 'Sin álbum', icon: 'image', onPress: () => move(null)},
        ...folders.map(folder => ({
          key: folder.id,
          title: folder.name,
          icon: 'folder',
          onPress: () => move(folder.id),
        })),
      ]}
    />
  );
}
