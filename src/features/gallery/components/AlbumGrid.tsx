import React, {useMemo} from 'react';
import {FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import type {GalleryFolder, GalleryMedia} from '../../../core/types';
import {colors, fontFamily} from '../../../core/theme';
import {searchText} from '../../../core/utils/searchText';
import {useGalleryStore} from '../store/useGalleryStore';
import {MediaPreview} from './MediaPreview';

interface AlbumGridProps {
  query: string;
  onOpen: (album: GalleryFolder) => void;
  onOptions: (album: GalleryFolder) => void;
  onNew: () => void;
}

export function AlbumGrid({query, onOpen, onOptions, onNew}: AlbumGridProps) {
  const {folders, media} = useGalleryStore();
  const insets = useSafeAreaInsets();
  const {width} = useWindowDimensions();
  const size = (width - 54) / 2;
  const covers = useMemo(() => {
    const result = new Map<number, GalleryMedia>();
    const chosen = new Map(folders.map(folder => [folder.id, folder.cover_media_id]));
    for (const file of media) {
      if (
        file.folder_id &&
        (!result.has(file.folder_id) || chosen.get(file.folder_id) === file.id)
      ) {
        result.set(file.folder_id, file);
      }
    }
    return result;
  }, [media, folders]);
  const term = searchText(query);
  const albums = term
    ? folders.filter(folder => searchText(folder.name).includes(term))
    : folders;

  return (
    <FlatList
      data={albums}
      numColumns={2}
      windowSize={5}
      initialNumToRender={4}
      maxToRenderPerBatch={3}
      keyExtractor={album => String(album.id)}
      contentContainerStyle={[styles.content, {paddingBottom: insets.bottom + 20}]}
      columnWrapperStyle={styles.row}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      ListEmptyComponent={
        <Pressable style={styles.empty} onPress={onNew}>
          <Text style={styles.label}>
            {term ? 'No se encontró ese álbum.' : 'Organizá tus fotos y videos en álbumes.'}
          </Text>
          <Text style={styles.new}>Crear álbum</Text>
        </Pressable>
      }
      renderItem={({item}) => {
        const file = covers.get(item.id);
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Mantené presionado para renombrar o quitar"
            onPress={() => onOpen(item)}
            onLongPress={() => onOptions(item)}
            style={{width: size}}
          >
            <View style={[styles.cover, {height: size}]}>
              {file ? (
                <MediaPreview key={file.id} file={file} />
              ) : (
                <Feather name="folder" size={36} color={colors.primary} />
              )}
            </View>
            <Text numberOfLines={1} style={styles.label}>
              {item.name}
            </Text>
            <Text style={styles.hint}>
              {item.media_count} {item.media_count === 1 ? 'archivo' : 'archivos'}
            </Text>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  content: {padding: 20},
  row: {gap: 14, marginBottom: 20},
  cover: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: colors.cardDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  label: {fontFamily: fontFamily.semiBold, color: colors.textPrimary, fontSize: 15},
  hint: {
    fontFamily: fontFamily.regular,
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 3,
  },
  empty: {alignItems: 'center', gap: 16, paddingVertical: 50},
  new: {fontFamily: fontFamily.semiBold, fontSize: 15, color: colors.primary},
});
