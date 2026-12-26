import React from 'react';
import {Alert, Pressable, StyleSheet, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {RoundButton} from '../../../core/components/EclipseHeader';
import {colors, fontFamily} from '../../../core/theme';
import type {GalleryMedia} from '../../../core/types';
import {useGalleryStore} from '../store/useGalleryStore';
import type {ViewerPanel} from './ViewerSheets';

interface ControlProps {
  file: GalleryMedia;
  index: number;
  onOpen: (panel: ViewerPanel) => void;
  onBack: () => void;
  onStep: (step: number) => void;
}

export function ViewerControls({file, index, onOpen, onBack, onStep}: ControlProps) {
  const insets = useSafeAreaInsets();
  const {media, folders, toggleFavorite, trashMedia, lock} = useGalleryStore();
  const folder = folders.find(album => album.id === file.folder_id);
  const remove = () =>
    Alert.alert('Mover a la papelera', 'Podés restaurar el archivo desde la papelera.', [
      {text: 'Cancelar', style: 'cancel'},
      {
        text: 'Mover',
        style: 'destructive',
        onPress: () =>
          trashMedia([file.id]).catch(() => Alert.alert('No se pudo mover a la papelera.')),
      },
    ]);
  const favorite = () =>
    toggleFavorite(file.id).catch(() => Alert.alert('No se pudo actualizar el favorito.'));

  return (
    <>
      <View style={[styles.top, {paddingTop: insets.top + 6}]}>
        <RoundButton
          label="Volver a la Biblioteca"
          icon="arrow-left"
          tone="plain"
          onPress={onBack}
        />
        <Text style={styles.counter}>
          {index + 1} de {media.length}
        </Text>
        <RoundButton label="Bloquear" icon="lock" tone="plain" onPress={lock} />
      </View>
      {index > 0 && (
        <View style={[styles.arrow, styles.left]}>
          <RoundButton
            label="Anterior"
            icon="chevron-left"
            tone="plain"
            onPress={() => onStep(-1)}
          />
        </View>
      )}
      {index < media.length - 1 && (
        <View style={[styles.arrow, styles.right]}>
          <RoundButton
            label="Siguiente"
            icon="chevron-right"
            tone="plain"
            onPress={() => onStep(1)}
          />
        </View>
      )}
      <View style={[styles.bottom, {paddingBottom: insets.bottom + 12}]}>
        {file.media_type === 'image' && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Editar notas"
            onPress={() => onOpen('notes')}
            style={styles.caption}
          >
            <Text style={styles.title} numberOfLines={2}>
              {file.notes || file.original_name}
            </Text>
            <Text style={styles.hint} numberOfLines={1}>
              {[folder?.name, file.created_at.split(/[T ]/)[0]].filter(Boolean).join(' · ')}
            </Text>
          </Pressable>
        )}
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              file.is_favorite ? 'Quitar de favoritos' : 'Agregar a favoritos'
            }
            style={styles.heart}
            onPress={favorite}
          >
            <MaterialCommunityIcons
              name={file.is_favorite ? 'heart' : 'heart-outline'}
              size={23}
              color={file.is_favorite ? colors.peach : colors.textPrimary}
            />
          </Pressable>
          <RoundButton
            label="Mover a un álbum"
            icon="folder"
            tone="plain"
            onPress={() => onOpen('move')}
          />
          <RoundButton
            label="Mover a la papelera"
            icon="trash-2"
            tone="plain"
            onPress={remove}
          />
          <RoundButton
            label="Detalles y opciones"
            icon="more-horizontal"
            tone="plain"
            onPress={() => onOpen('info')}
          />
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  top: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingBottom: 5,
    backgroundColor: 'rgba(5,6,12,0.64)',
  },
  counter: {fontFamily: fontFamily.medium, fontSize: 15, color: colors.textPrimary},
  bottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 14,
    paddingTop: 14,
    backgroundColor: 'rgba(5,6,12,0.68)',
  },
  caption: {alignItems: 'center', gap: 6, marginBottom: 16},
  title: {
    fontFamily: fontFamily.semiBold,
    color: colors.textPrimary,
    fontSize: 17,
    textAlign: 'center',
  },
  hint: {fontFamily: fontFamily.regular, color: colors.textSecondary, fontSize: 14},
  actions: {
    backgroundColor: colors.cardDark,
    borderRadius: 20,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 5,
  },
  heart: {minWidth: 46, minHeight: 46, alignItems: 'center', justifyContent: 'center'},
  arrow: {
    position: 'absolute',
    top: '47%',
    backgroundColor: 'rgba(5,6,12,0.46)',
    borderRadius: 24,
  },
  left: {left: 10},
  right: {right: 10},
});
