import React, {useMemo} from 'react';
import {FlatList, StyleSheet, Text, useWindowDimensions, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../../../app/navigation/types';
import {colors, fontFamily} from '../../../core/theme';
import {useGalleryStore} from '../store/useGalleryStore';
import {makeRows} from '../utils/mediaRows';
import {useGridSelection} from '../hooks/useGridSelection';
import {MediaThumbnail} from './MediaThumbnail';

const gap = 3;

export function MediaGrid() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {width} = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const {
    media,
    selectedIds,
    selectionMode,
    sortBy,
    toggleSelection,
    loading,
    showFavoritesOnly,
    searchQuery,
    filterCategoryId,
  } = useGalleryStore();
  const stride = (width + gap) / 3;
  const rows = useMemo(
    () => makeRows(media, stride, sortBy === 'date'),
    [media, stride, sortBy],
  );
  const selected = useMemo(() => new Set(selectedIds), [selectedIds]);
  const drag = useGridSelection(rows, stride, selectionMode);

  if (!media.length) {
    const filtered = !!searchQuery || filterCategoryId !== null;
    return (
      <View style={styles.empty}>
        {!loading && (
          <Text style={styles.message}>
            {filtered
              ? 'No hay coincidencias.'
              : showFavoritesOnly
              ? 'Marcá una foto o un video con el corazón para verlo acá.'
              : 'Usá el botón + para importar fotos o videos.'}
          </Text>
        )}
      </View>
    );
  }
  return (
    <View
      ref={drag.wrapper}
      style={styles.grid}
      onLayout={drag.measure}
      onTouchMove={drag.move}
      onTouchEnd={drag.finish}
      onTouchCancel={drag.finish}
    >
      <FlatList
        ref={drag.list}
        data={rows}
        windowSize={5}
        initialNumToRender={6}
        maxToRenderPerBatch={3}
        keyExtractor={row => row.key}
        style={styles.grid}
        contentContainerStyle={{paddingBottom: insets.bottom + (selectionMode ? 134 : 24)}}
        getItemLayout={(_rows, index) => ({
          index,
          offset: rows[index].offset,
          length: rows[index].length,
        })}
        scrollEnabled={!drag.dragging}
        onScroll={event => {
          drag.offset.current = event.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        renderItem={({item}) =>
          item.type === 'heading' ? (
            <View style={[styles.heading, {height: item.length}]}>
              <Text style={styles.day}>{item.label}</Text>
              <Text style={styles.count}>{item.count}</Text>
            </View>
          ) : (
            <View style={[styles.row, {height: stride}]}>
              {item.files.map((file, column) => (
                <MediaThumbnail
                  key={file.id}
                  item={file}
                  selected={selected.has(file.id)}
                  selectionMode={selectionMode}
                  onPress={() =>
                    selectionMode
                      ? toggleSelection(file.id)
                      : navigation.push('MediaViewer', {mediaId: file.id})
                  }
                  onLongPress={() => drag.start(item.start + column)}
                  size={stride - gap}
                />
              ))}
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {flex: 1},
  empty: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32},
  message: {
    fontFamily: fontFamily.medium,
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    justifyContent: 'space-between',
    paddingTop: 6,
  },
  day: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  count: {fontFamily: fontFamily.medium, fontSize: 13, color: colors.textSecondary},
  row: {flexDirection: 'row', gap},
});
