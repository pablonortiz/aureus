import React from 'react';
import {Pressable, StyleSheet, Text} from 'react-native';
import {colors, fontFamily} from '../theme';

interface FilterPillProps {
  title: string;
  active: boolean;
  onPress: () => void;
}

export function FilterPill({title, active, onPress}: FilterPillProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{selected: active}}
      style={({pressed}) => [
        styles.filter,
        active && styles.active,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.label, active && styles.activeLabel]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  filter: {
    minHeight: 38,
    justifyContent: 'center',
    backgroundColor: colors.cardDark,
    borderRadius: 24,
    paddingHorizontal: 13,
  },
  label: {fontFamily: fontFamily.semiBold, fontSize: 13, color: colors.textSecondary},
  active: {backgroundColor: colors.primary},
  activeLabel: {color: colors.onPrimary},
  pressed: {opacity: 0.6},
});
