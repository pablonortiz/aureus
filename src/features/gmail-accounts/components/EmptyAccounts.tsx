import React from 'react';
import {ImageBackground, Pressable, StyleSheet, Text, View} from 'react-native';
import {colors, fontFamily} from '../../../core/theme';

export function EmptyAccounts({onAdd}: {onAdd: () => void}) {
  return (
    <View style={styles.content}>
      <ImageBackground
        source={require('../../../assets/images/eclipse.jpg')}
        style={styles.art}
      />
      <Text style={styles.title}>Tu primera cuenta</Text>
      <Text style={styles.hint}>
        Guardá las direcciones de Gmail que usás y consultá en qué plataformas te registraste
        con cada una.
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={onAdd}
        style={({pressed}) => [styles.button, pressed && styles.pressed]}
      >
        <Text style={styles.label}>Agregar cuenta</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {paddingHorizontal: 20, alignItems: 'center'},
  art: {width: '100%', maxWidth: 460, aspectRatio: 1.8, overflow: 'hidden', borderRadius: 24},
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 23,
    letterSpacing: -0.7,
    color: colors.textPrimary,
    marginTop: 28,
  },
  hint: {
    fontFamily: fontFamily.regular,
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    color: colors.textSecondary,
    marginTop: 9,
    maxWidth: 315,
  },
  button: {
    marginTop: 22,
    paddingHorizontal: 23,
    paddingVertical: 14,
    borderRadius: 28,
    backgroundColor: colors.primary,
  },
  label: {fontFamily: fontFamily.semiBold, fontSize: 15, color: colors.onPrimary},
  pressed: {opacity: 0.7},
});
