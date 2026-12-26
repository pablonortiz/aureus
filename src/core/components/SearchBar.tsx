import React from 'react';
import {StyleSheet, TextInput, View} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import {colors, fontFamily} from '../theme';
import {RoundButton} from './EclipseHeader';

interface SearchBarProps {
  value: string;
  onChange: (text: string) => void;
  placeholder: string;
  onClose?: () => void;
}

export function SearchBar({value, onChange, placeholder, onClose}: SearchBarProps) {
  return (
    <View style={styles.row}>
      {onClose && <RoundButton label="Cerrar búsqueda" icon="arrow-left" onPress={onClose} />}
      <View style={styles.input}>
        <Feather name="search" size={18} color={colors.textSecondary} />
        <TextInput
          accessibilityLabel={placeholder}
          placeholder={placeholder}
          value={value}
          style={styles.text}
          onChangeText={onChange}
          placeholderTextColor={colors.textSecondary}
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus={!!onClose}
          returnKeyType="search"
        />
        {!!value && (
          <RoundButton
            icon="x"
            label="Borrar búsqueda"
            tone="plain"
            onPress={() => onChange('')}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 12,
  },
  input: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    gap: 10,
    backgroundColor: colors.cardDark,
    borderRadius: 17,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    minHeight: 48,
  },
  text: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    color: colors.textPrimary,
    paddingVertical: 10,
    paddingHorizontal: 0,
  },
});
