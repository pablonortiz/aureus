import React from 'react';
import {ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Feather from 'react-native-vector-icons/Feather';
import {useNavigation} from '@react-navigation/native';
import {Button} from '../../core/components/Button';
import {PinLock} from '../../core/components/PinLock';
import {RoundButton} from '../../core/components/EclipseHeader';
import {copyText} from '../../core/utils/copyText';
import {colors, fontFamily} from '../../core/theme';
import {useBackup} from './useBackup';

interface Props {
  onExit: () => void;
  onComplete: () => void;
}

function Done({issues, onComplete}: {issues: number; onComplete: () => void}) {
  return (
    <>
      <Feather
        name={issues ? 'alert-circle' : 'check-circle'}
        size={46}
        color={issues ? colors.peach : colors.successGreen}
      />
      <Text style={styles.title}>
        {issues ? 'Copia con observaciones' : 'Copia verificada'}
      </Text>
      <Text style={styles.body}>
        Volvimos a leer el ZIP y coincide con lo escrito. Guardá la clave en un lugar separado
        del archivo.
      </Text>
      {issues > 0 && (
        <Text style={styles.warning}>
          Hay {issues} diferencias entre los registros y los archivos disponibles. Revisalas
          desde la sección privada antes de borrar cualquier original.
        </Text>
      )}
      <Text style={styles.hint}>
        Podés abrir el archivo con 7-Zip. Aureus todavía no permite restaurarlo desde la app.
      </Text>
      <Button title="Continuar" fullWidth onPress={onComplete} />
    </>
  );
}

export function BackupView({onExit, onComplete}: Props) {
  const {key, saved, setSaved, unlocked, unlock, busy, issues, create} = useBackup(onExit);

  if (busy)
    return (
      <View style={styles.wait}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.body}>Preparando y verificando la copia…</Text>
        <Text style={styles.hint}>
          Dejá Aureus abierto. Si tenés muchos archivos puede tardar varios minutos.
        </Text>
      </View>
    );
  if (!unlocked && issues === null)
    return <PinLock action="backup" onExit={onExit} onUnlock={unlock} />;

  return (
    <SafeAreaView style={styles.page}>
      <ScrollView contentContainerStyle={styles.content}>
        {issues !== null ? (
          <Done issues={issues} onComplete={onComplete} />
        ) : (
          <>
            <View style={styles.back}>
              <RoundButton icon="arrow-left" tone="plain" label="Volver" onPress={onExit} />
            </View>
            <Text style={styles.title}>Copia local</Text>
            <Text style={styles.body}>
              Se incluirán la base de datos y los archivos internos, también los privados.
              Elegí un destino local con espacio suficiente.
            </Text>
            <View style={styles.panel}>
              <Text style={styles.label}>Clave del ZIP</Text>
              {key ? (
                <Text style={styles.key} numberOfLines={1} adjustsFontSizeToFit>
                  {key}
                </Text>
              ) : (
                <ActivityIndicator color={colors.primary} />
              )}
              <Pressable
                disabled={!key}
                accessibilityRole="button"
                style={styles.copy}
                onPress={() => copyText(key, true)}
              >
                <Feather name="copy" size={18} color={colors.primary} />
                <Text style={styles.copyText}>Copiar clave</Text>
              </Pressable>
            </View>
            <Text style={styles.warning}>
              Guardala en tu gestor de contraseñas. Aureus no puede recuperarla.
            </Text>
            <Text style={styles.hint}>
              El ZIP cifra el contenido. La cantidad y el tamaño de los archivos siguen siendo
              visibles. Se puede extraer con 7-Zip. Aureus todavía no lo restaura
              automáticamente.
            </Text>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{checked: saved}}
              disabled={!key}
              onPress={() => setSaved(!saved)}
              style={styles.confirm}
            >
              <Feather
                name={saved ? 'check-square' : 'square'}
                size={23}
                color={colors.primary}
              />
              <Text style={styles.label}>Guardé la clave fuera de Aureus</Text>
            </Pressable>
            {saved && (
              <Button title="Elegir destino" fullWidth icon="folder" onPress={create} />
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export function BackupScreen() {
  const navigation = useNavigation();
  return <BackupView onExit={navigation.goBack} onComplete={navigation.goBack} />;
}

const styles = StyleSheet.create({
  page: {flex: 1, backgroundColor: colors.backgroundDark},
  content: {
    padding: 24,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 520,
    gap: 20,
    flexGrow: 1,
    justifyContent: 'center',
  },
  back: {alignSelf: 'flex-start', marginLeft: -10},
  title: {
    fontSize: 30,
    letterSpacing: -1,
    fontFamily: fontFamily.bold,
    color: colors.textPrimary,
  },
  body: {
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.textPrimary,
  },
  warning: {fontFamily: fontFamily.medium, fontSize: 15, lineHeight: 22, color: colors.peach},
  hint: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
  },
  panel: {padding: 20, gap: 12, backgroundColor: colors.cardDark, borderRadius: 22},
  label: {
    fontFamily: fontFamily.semiBold,
    fontSize: 15,
    color: colors.textPrimary,
    flexShrink: 1,
  },
  key: {fontFamily: 'monospace', color: colors.textPrimary, fontSize: 17},
  copy: {
    alignSelf: 'flex-start',
    minHeight: 44,
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  copyText: {fontFamily: fontFamily.bold, color: colors.primary, fontSize: 15},
  confirm: {minHeight: 48, alignItems: 'center', flexDirection: 'row', gap: 12},
  wait: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.backgroundDark,
    gap: 20,
    padding: 30,
  },
});
