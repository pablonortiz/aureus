import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import {colors, fontFamily} from '../../../core/theme';
import type {ClipboardLink} from '../../../core/types';
import {copyText} from '../../../core/utils/copyText';
import {entryText} from '../utils/entries';

interface EntryProps {
  entry: ClipboardLink;
  onOpen: () => void;
}

export function EntryCard({entry, onOpen}: EntryProps) {
  const note = entry.type === 'note';
  const value = entryText(entry);
  const details = [entry.folder_name, ...(entry.tags || []).map(tag => tag.name)]
    .filter(Boolean)
    .join(' · ');
  return (
    <View style={styles.card}>
      <Pressable
        style={({pressed}) => [styles.info, pressed && styles.pressed]}
        accessibilityRole="button"
        onPress={onOpen}
      >
        <View style={styles.line}>
          <Feather name={note ? 'file-text' : 'link'} size={14} color={colors.primary} />
          <Text numberOfLines={1} style={styles.meta}>
            {details || (note ? 'Nota' : 'Enlace')}
          </Text>
          {entry.pinned && <Feather name="star" size={14} color={colors.peach} />}
        </View>
        <Text numberOfLines={2} style={styles.title}>
          {entry.title}
        </Text>
        <Text numberOfLines={note ? 2 : 1} style={styles.preview}>
          {value}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={note ? 'Copiar nota' : 'Copiar enlace'}
        style={({pressed}) => [styles.copy, pressed && styles.pressed]}
        onPress={() => copyText(value, entry.is_private)}
      >
        <Feather name="copy" size={21} color={colors.textPrimary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cardDark,
    borderRadius: 20,
    marginHorizontal: 20,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {flex: 1, paddingLeft: 17, paddingVertical: 18, gap: 4},
  line: {flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6},
  meta: {flexShrink: 1, fontFamily: fontFamily.medium, color: colors.primary, fontSize: 13},
  title: {fontFamily: fontFamily.semiBold, color: colors.textPrimary, fontSize: 16},
  preview: {
    fontFamily: fontFamily.regular,
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  copy: {width: 60, minHeight: 65, alignItems: 'center', justifyContent: 'center'},
  pressed: {opacity: 0.6},
});
