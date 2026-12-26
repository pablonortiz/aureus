import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {colors, fontFamily} from '../../../core/theme';

const sections = ['Fotos', 'Álbumes', 'Favoritos'] as const;
export type LibraryTab = (typeof sections)[number];

interface LibraryTabsProps {
  current: LibraryTab;
  onSelect: (tab: LibraryTab) => void;
}

export function LibraryTabs({current, onSelect}: LibraryTabsProps) {
  return (
    <View style={styles.tabs}>
      {sections.map(tab => (
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{selected: tab === current}}
          onPress={() => onSelect(tab)}
          key={tab}
          style={[styles.tab, tab === current && styles.active]}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[styles.label, tab === current && styles.activeLabel]}
          >
            {tab}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardDark,
    borderRadius: 25,
    padding: 4,
    marginHorizontal: 20,
  },
  tab: {
    flex: 1,
    minHeight: 38,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 4,
  },
  active: {backgroundColor: colors.primary},
  label: {fontFamily: fontFamily.semiBold, color: colors.textSecondary, fontSize: 13},
  activeLabel: {color: colors.onPrimary},
});
