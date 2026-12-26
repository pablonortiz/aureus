import React, {useState} from 'react';
import {Alert, Pressable, StyleSheet, Text, View} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import type {GalleryMedia} from '../../../core/types';
import {ActionSheet} from '../../../core/components/ActionSheet';
import {Input} from '../../../core/components';
import {colors, fontFamily} from '../../../core/theme';
import {searchText} from '../../../core/utils/searchText';
import {useGalleryStore} from '../store/useGalleryStore';
import {MoveSheet} from './MoveSheet';
import {confirmExport} from './MediaSelection';

export type ViewerPanel = 'info' | 'move' | 'notes' | 'categories';
interface ViewerSheetsProps {
  panel: ViewerPanel;
  file: GalleryMedia;
  onChange: (panel: ViewerPanel | null) => void;
}

function description(file: GalleryMedia) {
  const details = [
    file.media_type === 'image' ? 'Imagen' : 'Video',
    file.file_size >= 1048576
      ? `${(file.file_size / 1048576).toFixed(1)} MB`
      : `${Math.round(file.file_size / 1024)} KB`,
    file.width && file.height ? `${file.width} × ${file.height}` : null,
    file.duration ? `${file.duration} s` : null,
  ];
  return details.filter(Boolean).join('  ·  ');
}

export function ViewerSheets({file, panel, onChange}: ViewerSheetsProps) {
  const {categories, updateNotes, assignCategories} = useGalleryStore();
  const [notes, setNotes] = useState(file.notes || '');
  const [query, setQuery] = useState('');
  const [checked, setChecked] = useState(
    () => new Set(file.categories?.map(category => category.id)),
  );
  const close = () => onChange(null);
  const save = (operation: Promise<void>) =>
    operation.catch(() => Alert.alert('No se pudieron guardar los cambios.'));
  const toggle = (categoryId: number) => {
    const next = new Set(checked);
    if (!next.delete(categoryId)) next.add(categoryId);
    setChecked(next);
  };

  if (panel === 'move') return <MoveSheet ids={[file.id]} onClose={close} />;
  if (panel === 'notes')
    return (
      <ActionSheet
        title="Notas"
        onClose={close}
        actions={[
          {
            title: 'Guardar cambios',
            icon: 'check',
            onPress: () => save(updateNotes(file.id, notes)),
          },
        ]}
      >
        <Input
          multiline
          placeholder="Agregar una nota"
          value={notes}
          onChangeText={setNotes}
          autoFocus
          style={styles.input}
        />
      </ActionSheet>
    );

  if (panel === 'categories')
    return (
      <ActionSheet
        title="Categorías"
        onClose={close}
        actions={[
          {
            title: 'Guardar categorías',
            icon: 'check',
            onPress: () => save(assignCategories(file.id, Array.from(checked))),
          },
        ]}
      >
        <Input
          placeholder="Buscar categoría"
          icon="search"
          value={query}
          onChangeText={setQuery}
          style={styles.input}
        />
        {categories
          .filter(entry => searchText(entry.name).includes(searchText(query)))
          .map(category => (
            <Pressable
              key={category.id}
              accessibilityRole="checkbox"
              accessibilityState={{checked: checked.has(category.id)}}
              onPress={() => toggle(category.id)}
              style={styles.option}
            >
              <View
                style={[styles.dot, {backgroundColor: category.color || colors.primary}]}
              />
              <Text style={styles.label}>{category.name}</Text>
              <Feather
                name={checked.has(category.id) ? 'check-circle' : 'circle'}
                color={colors.primary}
                size={19}
              />
            </Pressable>
          ))}
      </ActionSheet>
    );

  return (
    <ActionSheet
      title={file.original_name}
      onClose={close}
      actions={[
        {title: 'Notas', icon: 'edit-3', onPress: () => onChange('notes')},
        {title: 'Categorías', icon: 'tag', onPress: () => onChange('categories')},
        {
          title: 'Exportar a Descargas',
          icon: 'download',
          onPress: () => confirmExport([file.id]),
        },
      ]}
    >
      <Text selectable style={styles.detail}>
        {description(file)}
      </Text>
      <Text style={styles.detail}>{file.created_at.replace('T', ' ').split('.')[0]}</Text>
      {!!file.notes && <Text style={styles.detail}>{file.notes}</Text>}
      {!!file.categories?.length && (
        <Text style={styles.detail}>
          {file.categories.map(category => category.name).join(' · ')}
        </Text>
      )}
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  detail: {
    fontFamily: fontFamily.regular,
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 21,
    marginBottom: 12,
  },
  input: {marginBottom: 12},
  option: {flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, minHeight: 48},
  dot: {width: 10, height: 10, borderRadius: 5},
  label: {flex: 1, fontFamily: fontFamily.medium, fontSize: 15, color: colors.textPrimary},
});
