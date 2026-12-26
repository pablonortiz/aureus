import React from 'react';
import {Alert} from 'react-native';
import {useGalleryStore} from '../store/useGalleryStore';
import {SelectionBar} from './SelectionBar';

export function confirmExport(ids: number[]) {
  Alert.alert('Exportar a Descargas', 'Se crearán copias visibles fuera de la Biblioteca.', [
    {text: 'Cancelar', style: 'cancel'},
    {
      text: 'Exportar',
      onPress: async () => {
        try {
          const files = await useGalleryStore.getState().exportMedia(ids);
          Alert.alert(
            'Exportación completa',
            `Archivos guardados en Descargas · ${files.length}`,
          );
        } catch {
          Alert.alert(
            'Exportación incompleta',
            'Revisá Descargas. Los originales siguen en la Biblioteca.',
          );
        }
      },
    },
  ]);
}

export function MediaSelection({onMove}: {onMove: () => void}) {
  const {selectedIds, media, clearSelection, trashMedia, favoriteMedia} = useGalleryStore();
  const selected = new Set(selectedIds);
  const mark = media.some(file => selected.has(file.id) && !file.is_favorite);
  const remove = () =>
    Alert.alert(
      'Mover a la papelera',
      `Vas a mover ${selectedIds.length} ${
        selectedIds.length === 1 ? 'archivo' : 'archivos'
      }. Podés restaurarlos después.`,
      [
        {text: 'Cancelar', style: 'cancel'},
        {
          text: 'Mover',
          style: 'destructive',
          onPress: () =>
            trashMedia(selectedIds).catch(() =>
              Alert.alert('No se pudo mover a la papelera.'),
            ),
        },
      ],
    );
  return (
    <SelectionBar
      count={selectedIds.length}
      onCancel={clearSelection}
      onMove={onMove}
      favoriteLabel={mark ? 'Favorito' : 'Quitar ♥'}
      onFavorite={() =>
        favoriteMedia(selectedIds, mark).catch(() =>
          Alert.alert('No se pudieron actualizar los favoritos.'),
        )
      }
      onDelete={remove}
      onExport={() => confirmExport(selectedIds)}
    />
  );
}
