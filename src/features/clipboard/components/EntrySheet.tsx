import React from 'react';
import {Alert, Linking, StyleSheet, Text} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../../../app/navigation/types';
import {ActionSheet} from '../../../core/components/ActionSheet';
import {colors, fontFamily} from '../../../core/theme';
import type {ClipboardLink} from '../../../core/types';
import {entryText} from '../utils/entries';
import {useClipboardStore} from '../store/useClipboardStore';

export function EntrySheet({entry, onClose}: {entry: ClipboardLink; onClose: () => void}) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {deleteLink, togglePinned} = useClipboardStore();

  const remove = () =>
    Alert.alert(
      'Eliminar de Clipboard',
      `¿Eliminás «${entry.title}»? Esta acción no se puede deshacer.`,
      [
        {text: 'Cancelar', style: 'cancel'},
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => deleteLink(entry.id).catch(() => Alert.alert('No se pudo eliminar')),
        },
      ],
    );

  const visit = () =>
    Linking.openURL(entry.url).catch(() =>
      Alert.alert('No se pudo abrir el enlace', 'Revisá la dirección guardada.'),
    );

  return (
    <ActionSheet
      title={entry.title}
      onClose={onClose}
      actions={[
        ...(entry.type === 'link'
          ? [{title: 'Abrir enlace', icon: 'external-link', onPress: visit}]
          : []),
        {
          title: entry.pinned ? 'Desfijar' : 'Fijar arriba',
          icon: 'star',
          onPress: () =>
            togglePinned(entry.id, !!entry.pinned).catch(() =>
              Alert.alert('No se pudo guardar'),
            ),
        },
        {
          title: 'Editar',
          icon: 'edit-3',
          onPress: () => navigation.navigate('EditItem', {itemId: entry.id}),
        },
        {title: 'Eliminar', icon: 'trash-2', danger: true, onPress: remove},
      ]}
    >
      <Text selectable style={styles.content}>
        {entryText(entry)}
      </Text>
      {entry.type === 'link' && !!entry.notes && (
        <Text selectable style={styles.content}>
          {entry.notes}
        </Text>
      )}
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  content: {
    fontFamily: fontFamily.regular,
    color: colors.textSecondary,
    fontSize: 16,
    lineHeight: 23,
    paddingBottom: 22,
  },
});
