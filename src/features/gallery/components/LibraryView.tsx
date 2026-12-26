import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Feather from 'react-native-vector-icons/Feather';
import {colors, fontFamily} from '../../../core/theme';
import {PageTitle, RoundButton} from '../../../core/components/EclipseHeader';
import {SearchBar} from '../../../core/components/SearchBar';
import {useGalleryStore} from '../store/useGalleryStore';
import {useLibrary} from '../hooks/useLibrary';
import {MediaGrid} from './MediaGrid';
import {AlbumGrid} from './AlbumGrid';
import {LibraryTabs} from './LibraryTabs';
import {LibraryMenu} from './LibraryMenu';
import {MediaSelection} from './MediaSelection';
import {ImportToast} from './ImportToast';

function ActiveFilters() {
  const {
    categories,
    filterCategoryId,
    sortBy,
    currentFolderId,
    showFavoritesOnly,
    loadMedia,
    clearSelection,
  } = useGalleryStore();
  const category = categories.find(entry => entry.id === filterCategoryId);
  const labels = [
    category?.name,
    sortBy === 'size' ? 'Por tamaño' : null,
    currentFolderId && showFavoritesOnly ? 'Favoritos' : null,
  ].filter(Boolean);
  if (!labels.length) return null;
  const reset = () => {
    clearSelection();
    useGalleryStore.setState({
      filterCategoryId: null,
      sortBy: 'date',
      showFavoritesOnly: !currentFolderId && showFavoritesOnly,
    });
    loadMedia();
  };
  return (
    <Pressable
      style={styles.filter}
      onPress={reset}
      accessibilityRole="button"
      accessibilityLabel="Limpiar filtros"
    >
      <Text style={styles.label}>{labels.join(' · ')}</Text>
      <Feather name="x" size={16} color={colors.primary} />
    </Pressable>
  );
}

export function LibraryView() {
  const insets = useSafeAreaInsets();
  const {selectionMode, selectedIds, media, selectAll, clearSelection} = useGalleryStore();
  const {tab, panel, setPanel, query, search, change, album, albums, exit, back} =
    useLibrary();
  const allSelected = selectedIds.length === media.length;
  const editing = selectionMode && !albums;
  return (
    <View style={[styles.page, {paddingTop: insets.top + 8}]}>
      <View style={styles.tools}>
        <RoundButton label="Volver" icon="arrow-left" tone="plain" onPress={back} />
        <View style={styles.spacer} />
        {editing ? (
          <RoundButton
            label={allSelected ? 'Deseleccionar todo' : 'Seleccionar todo'}
            icon="check-square"
            tone="plain"
            onPress={allSelected ? clearSelection : selectAll}
          />
        ) : (
          <RoundButton
            label="Buscar"
            icon="search"
            tone="plain"
            onPress={() => search(query === null ? '' : null)}
          />
        )}
        <RoundButton label="Bloquear y salir" icon="lock" tone="accent" onPress={exit} />
        <RoundButton
          label="Opciones"
          icon="more-horizontal"
          tone="plain"
          onPress={() => setPanel('tools')}
        />
      </View>
      {query !== null ? (
        <SearchBar
          value={query}
          onChange={search}
          onClose={() => search(null)}
          placeholder={albums ? 'Buscar álbum' : 'Nombre, nota, álbum o categoría'}
        />
      ) : (
        <PageTitle
          title={album?.name || 'Biblioteca'}
          addLabel={albums ? 'Nuevo álbum' : 'Agregar a Biblioteca'}
          onAdd={editing ? undefined : () => setPanel(albums ? 'new' : 'import')}
        />
      )}
      {!album && <LibraryTabs current={tab} onSelect={next => change(next)} />}
      {albums ? (
        <AlbumGrid
          query={query || ''}
          onOpen={folder => change('Álbumes', folder)}
          onOptions={folder => setPanel({album: folder})}
          onNew={() => setPanel('new')}
        />
      ) : (
        <>
          <ActiveFilters />
          <MediaGrid key={album?.id || tab} />
        </>
      )}
      <ImportToast />
      {editing && <MediaSelection onMove={() => setPanel('move')} />}
      {panel && <LibraryMenu panel={panel} onChange={setPanel} albums={albums} />}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {flex: 1, backgroundColor: colors.backgroundDark},
  tools: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  spacer: {flex: 1},
  filter: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    alignItems: 'center',
    gap: 10,
    marginLeft: 20,
    marginTop: 8,
    padding: 10,
    backgroundColor: colors.cardDark,
    borderRadius: 18,
  },
  label: {fontFamily: fontFamily.medium, fontSize: 13, color: colors.primary},
});
