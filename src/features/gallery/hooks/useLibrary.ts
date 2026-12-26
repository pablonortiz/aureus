import {useCallback, useState} from 'react';
import {Alert, BackHandler} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {useGalleryStore} from '../store/useGalleryStore';
import type {LibraryTab} from '../components/LibraryTabs';
import type {LibraryPanel} from '../components/LibraryMenu';
import type {GalleryFolder} from '../../../core/types';

export function useLibrary() {
  const navigation = useNavigation();
  const {
    loadMedia,
    loadFolders,
    loadCategories,
    selectionMode,
    clearSelection,
    currentFolderId,
    folders,
  } = useGalleryStore();
  const [tab, setTab] = useState<LibraryTab>('Fotos');
  const [panel, setPanel] = useState<LibraryPanel | null>(null);
  const [query, setQuery] = useState<string | null>(null);
  const album = folders.find(folder => folder.id === currentFolderId);
  const albums = tab === 'Álbumes' && !album;

  useFocusEffect(
    useCallback(() => {
      Promise.all([loadFolders(), loadCategories(), loadMedia()]).catch(() =>
        Alert.alert('No se pudo cargar la Biblioteca.', 'Volvé a intentarlo.'),
      );
    }, [loadFolders, loadCategories, loadMedia]),
  );

  const change = useCallback(
    (section: LibraryTab, folder?: GalleryFolder) => {
      setQuery(null);
      clearSelection();
      setTab(section);
      useGalleryStore.setState({
        searchQuery: '',
        filterCategoryId: null,
        showFavoritesOnly: section === 'Favoritos',
      });
      loadMedia(folder?.id ?? null);
    },
    [clearSelection, loadMedia],
  );

  const search = useCallback(
    (text: string | null) => {
      setQuery(text);
      clearSelection();
      if (!albums) {
        useGalleryStore.setState({searchQuery: text || ''});
        loadMedia();
      }
    },
    [albums, clearSelection, loadMedia],
  );

  const back = useCallback(() => {
    if (selectionMode) clearSelection();
    else if (query !== null) search(null);
    else if (currentFolderId !== null) change('Álbumes');
    else return false;
    return true;
  }, [selectionMode, clearSelection, query, search, currentFolderId, change]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', back);
      return () => subscription.remove();
    }, [back]),
  );

  const exit = () => navigation.goBack();
  return {
    tab,
    panel,
    setPanel,
    query,
    search,
    change,
    album,
    albums,
    exit,
    back: () => {
      if (!back()) exit();
    },
  };
}
