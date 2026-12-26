import React, {useState} from 'react';
import {Alert, Linking, Pressable, StyleSheet, Text, View} from 'react-native';
import {colors, fontFamily} from '../../../core/theme';
import {copyText} from '../../../core/utils/copyText';
import {useSourceFinderStore} from '../store/useSourceFinderStore';

export async function openPublicImage(url: string) {
  try {
    if (!/^https?:\/\/[^/\s]+/i.test(url)) throw new Error();
    await Linking.openURL(url);
  } catch {
    Alert.alert('No se pudo abrir el enlace', 'Revisá la dirección e intentá de nuevo.');
  }
}

interface Props {
  searchId: number;
  url: string;
  failed: boolean;
}

export function ImageFallback({searchId, url, failed}: Props) {
  const [busy, setBusy] = useState(false);
  const retryImage = useSourceFinderStore(state => state.retryImage);
  async function retry() {
    setBusy(true);
    try {
      await retryImage(searchId, url);
    } catch (error) {
      Alert.alert(
        'Falló la consulta',
        error instanceof Error ? error.message : 'Probá de nuevo más tarde.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.section}>
      <Text style={styles.title}>
        {failed ? 'Esta foto quedó sin consultar' : 'Sin coincidencias del 50 % o más'}
      </Text>
      <Text style={styles.hint}>
        {failed
          ? 'Podés reintentar sin repetir el resto de la búsqueda.'
          : 'Podés abrir la imagen pública y buscarla con Lens desde el navegador.'}
      </Text>
      <View style={styles.actions}>
        {failed && (
          <Pressable
            accessibilityRole="button"
            style={styles.action}
            disabled={busy}
            onPress={retry}
          >
            <Text style={styles.label}>{busy ? 'Buscando…' : 'Reintentar'}</Text>
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          style={styles.action}
          onPress={() => openPublicImage(url)}
        >
          <Text style={styles.label}>Abrir imagen</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          style={styles.action}
          onPress={() => copyText(url)}
        >
          <Text style={styles.label}>Copiar URL</Text>
        </Pressable>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  section: {gap: 8, paddingTop: 10},
  title: {fontFamily: fontFamily.bold, fontSize: 16, color: colors.textPrimary},
  hint: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
  },
  actions: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  action: {
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: colors.primaryLight,
  },
  label: {fontFamily: fontFamily.bold, fontSize: 13, color: colors.primary},
});
