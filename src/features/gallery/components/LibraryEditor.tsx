import React, {useState} from 'react';
import {Alert, Modal, Pressable, StyleSheet, Text, View} from 'react-native';
import {Button, Input} from '../../../core/components';
import {RoundButton} from '../../../core/components/EclipseHeader';
import {getDatabase} from '../../../core/database';
import {colors, fontFamily} from '../../../core/theme';
import type {GalleryFolder} from '../../../core/types';
import {useGalleryStore} from '../store/useGalleryStore';

type Editor = 'code' | 'new' | GalleryFolder;

export function LibraryEditor({target, onClose}: {target: Editor; onClose: () => void}) {
  const code = target === 'code';
  const [value, setValue] = useState(() => {
    if (code)
      return String(
        getDatabase().executeSync(
          "SELECT value FROM app_settings WHERE key='gallery_secret_code'",
        ).rows[0]?.value ?? '',
      );
    return typeof target === 'object' ? target.name : '';
  });
  const [saving, setSaving] = useState(false);
  const {createFolder, renameFolder} = useGalleryStore();

  const save = async () => {
    const input = value.trim();
    if (code && !/^(0|[1-9]\d{0,14})$/.test(input)) {
      Alert.alert('Ingresá un entero de hasta 15 dígitos sin ceros a la izquierda.');
      return;
    }
    if (!input) return Alert.alert('Ingresá el nombre del álbum');
    setSaving(true);
    try {
      if (target === 'code') {
        await getDatabase().execute(
          "INSERT OR REPLACE INTO app_settings (key,value) VALUES ('gallery_secret_code',?)",
          [input],
        );
      } else if (target === 'new') await createFolder(input);
      else await renameFolder(target.id, input);
      onClose();
    } catch {
      setSaving(false);
      Alert.alert('No se pudo guardar', 'Volvé a intentarlo.');
    }
  };

  return (
    <Modal transparent visible onRequestClose={onClose} animationType="fade">
      <View style={styles.overlay}>
        <Pressable
          accessibilityLabel="Cerrar"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.sheet}>
          <View style={styles.row}>
            <Text style={styles.title}>
              {code
                ? 'Código de acceso'
                : target === 'new'
                ? 'Nuevo álbum'
                : 'Renombrar álbum'}
            </Text>
            <RoundButton label="Cancelar" icon="x" onPress={onClose} />
          </View>
          {code && (
            <Text style={styles.hint}>
              El resultado que abre el acceso privado desde la calculadora. El PIN se
              mantiene.
            </Text>
          )}
          <Input
            value={value}
            onChangeText={setValue}
            keyboardType={code ? 'number-pad' : 'default'}
            placeholder={code ? 'Resultado' : 'Nombre del álbum'}
            autoFocus
            onSubmitEditing={save}
          />
          <Button
            title={target === 'new' ? 'Crear álbum' : 'Guardar'}
            fullWidth
            onPress={save}
            loading={saving}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(5,6,13,0.72)',
    padding: 20,
  },
  sheet: {padding: 20, gap: 16, backgroundColor: colors.backgroundDark, borderRadius: 24},
  row: {flexDirection: 'row', alignItems: 'center', gap: 8},
  title: {
    flex: 1,
    fontFamily: fontFamily.bold,
    color: colors.textPrimary,
    fontSize: 21,
    letterSpacing: -0.6,
  },
  hint: {
    fontFamily: fontFamily.regular,
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
});
