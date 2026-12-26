import React from 'react';
import {Image, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Button} from '../core/components/Button';
import {colors, fontFamily} from '../core/theme';

interface StartupProps {
  failed: boolean;
  onRetry: () => void;
  onProceed: () => void;
  onBackup: () => void;
}

export function StartupScreen({failed, onRetry, onProceed, onBackup}: StartupProps) {
  return (
    <SafeAreaView style={styles.page}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.brand}>
          <Image source={require('../assets/images/aureus-logo.png')} style={styles.logo} />
          <Text style={styles.wordmark}>Aureus</Text>
        </View>
        <View style={styles.art}>
          <Image source={require('../assets/images/eclipse.jpg')} style={styles.cover} />
        </View>
        <Text style={styles.title}>
          {failed ? 'No se pudo abrir tu base local' : 'Antes de actualizar'}
        </Text>
        <Text style={styles.body}>
          {failed
            ? 'No desinstales Aureus ni borres sus datos. Revisá el espacio disponible y probá de nuevo. Si el problema sigue, conservá la instalación para poder revisarla.'
            : 'Encontramos tus datos anteriores. Podés guardar una copia cifrada en este dispositivo antes de abrir el nuevo diseño.'}
        </Text>
        {failed ? (
          <Button fullWidth onPress={onRetry} title="Reintentar" />
        ) : (
          <>
            <Button fullWidth onPress={onBackup} title="Crear una copia" icon="shield" />
            <Button
              fullWidth
              onPress={onProceed}
              title="Continuar sin copia"
              variant="ghost"
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: {flex: 1, backgroundColor: colors.backgroundDark},
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 500,
    padding: 25,
    gap: 12,
  },
  brand: {flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 20},
  logo: {width: 38, height: 38},
  wordmark: {
    fontSize: 23,
    fontFamily: fontFamily.bold,
    color: colors.textPrimary,
    letterSpacing: -0.7,
  },
  art: {
    width: '100%',
    aspectRatio: 2.1,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: colors.cardDark,
    marginBottom: 14,
  },
  cover: {width: '100%', height: '100%'},
  title: {
    fontSize: 30,
    letterSpacing: -1.2,
    fontFamily: fontFamily.bold,
    color: colors.textPrimary,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontFamily: fontFamily.regular,
    color: colors.textSecondary,
    marginBottom: 22,
  },
});
