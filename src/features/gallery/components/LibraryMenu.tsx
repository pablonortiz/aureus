import React from 'react';
import {Alert} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../../../app/navigation/types';
import type {GalleryFolder} from '../../../core/types';
import {ActionSheet} from '../../../core/components/ActionSheet';
import {useGalleryStore} from '../store/useGalleryStore';
import {importMedia} from '../services/importSession';
import {LibraryEditor} from './LibraryEditor';
import {IntegritySheet} from './IntegritySheet';
import {MoveSheet} from './MoveSheet';

export type LibraryPanel =
  | 'tools'
  | 'check'
  | 'import'
  | 'move'
  | 'code'
  | 'new'
  | 'filters'
  | {album: GalleryFolder; edit?: boolean};

interface LibraryMenuProps {
  panel: LibraryPanel;
  albums: boolean;
  onChange: (panel: LibraryPanel | null) => void;
}

export function LibraryMenu({panel, onChange, albums}: LibraryMenuProps) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    media,
    folders,
    selectedIds,
    sortBy,
    showFavoritesOnly,
    currentFolderId,
    categories,
    filterCategoryId,
    selectAll,
    clearSelection,
    loadMedia,
    deleteFolder,
  } = useGalleryStore();
  const close = () => onChange(null);

  if (panel === 'check') return <IntegritySheet onClose={close} />;
  if (panel === 'code' || panel === 'new')
    return <LibraryEditor target={panel} onClose={close} />;
  if (typeof panel === 'object') {
    const {album} = panel;
    if (panel.edit) return <LibraryEditor target={album} onClose={close} />;
    return (
      <ActionSheet
        title={album.name}
        onClose={close}
        actions={[
          {
            title: 'Renombrar álbum',
            icon: 'edit-3',
            onPress: () => onChange({album, edit: true}),
          },
          {
            title: 'Quitar álbum',
            icon: 'trash-2',
            danger: true,
            onPress: () =>
              Alert.alert(
                'Quitar álbum',
                'Los archivos quedan en Fotos. ¿Querés quitar el álbum?',
                [
                  {text: 'Cancelar', style: 'cancel'},
                  {
                    text: 'Quitar',
                    style: 'destructive',
                    onPress: () => deleteFolder(album.id),
                  },
                ],
              ),
          },
        ]}
      />
    );
  }
  if (panel === 'move') return <MoveSheet ids={selectedIds} onClose={close} />;
  if (panel === 'import')
    return (
      <ActionSheet
        title="Agregar"
        onClose={close}
        actions={[
          {
            title: 'Importar fotos o videos',
            icon: 'image',
            onPress: () => importMedia('picker'),
          },
          {title: 'Tomar una foto', icon: 'camera', onPress: () => importMedia('camera')},
          {title: 'Crear álbum', icon: 'folder-plus', onPress: () => onChange('new')},
        ]}
      />
    );

  const filter = (id: number | null) => {
    useGalleryStore.setState({filterCategoryId: id});
    clearSelection();
    loadMedia();
  };
  if (panel === 'filters')
    return (
      <ActionSheet
        title="Filtrar por categoría"
        onClose={close}
        actions={[
          {
            title: 'Todas',
            icon: filterCategoryId === null ? 'check' : 'circle',
            onPress: () => filter(null),
          },
          ...categories.map(category => ({
            title: category.name,
            icon: filterCategoryId === category.id ? 'check' : 'tag',
            onPress: () => filter(category.id),
          })),
        ]}
      />
    );

  const sort = () => {
    useGalleryStore.setState({sortBy: sortBy === 'size' ? 'date' : 'size'});
    loadMedia();
  };
  const favorites = () => {
    useGalleryStore.setState({showFavoritesOnly: !showFavoritesOnly});
    clearSelection();
    loadMedia();
  };
  const allSelected = media.length === selectedIds.length;
  return (
    <ActionSheet
      title={`${media.length} ${media.length === 1 ? 'archivo' : 'archivos'} · ${
        folders.length
      } ${folders.length === 1 ? 'álbum' : 'álbumes'}`}
      onClose={close}
      actions={[
        ...(!albums && media.length
          ? [
              {
                title: allSelected ? 'Cancelar selección' : 'Seleccionar todo',
                icon: 'check-square',
                onPress: allSelected ? clearSelection : selectAll,
              },
            ]
          : []),
        ...(currentFolderId
          ? [
              {
                title: showFavoritesOnly ? 'Mostrar todo el álbum' : 'Solo favoritos',
                icon: 'heart',
                onPress: favorites,
              },
            ]
          : []),
        ...(!albums
          ? [
              {
                title: sortBy === 'date' ? 'Ordenar por tamaño' : 'Ordenar por fecha',
                icon: 'bar-chart-2',
                onPress: sort,
              },
              {
                title: 'Filtrar por categoría',
                icon: 'filter',
                onPress: () => onChange('filters'),
              },
            ]
          : []),
        {
          title: 'Gestionar categorías',
          icon: 'tag',
          onPress: () => navigation.navigate('ManageGalleryCategories'),
        },
        {
          title: 'Papelera',
          icon: 'trash-2',
          onPress: () => navigation.navigate('GalleryTrash'),
        },
        {title: 'Verificar archivos', icon: 'shield', onPress: () => onChange('check')},
        {title: 'Código de acceso', icon: 'hash', onPress: () => onChange('code')},
      ]}
    />
  );
}
