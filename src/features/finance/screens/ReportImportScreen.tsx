import React, {useEffect} from 'react';
import {FlatList, NativeModules, Pressable, StyleSheet, Text, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Feather from 'react-native-vector-icons/Feather';
import {Button, Header} from '../../../core/components';
import {colors, fontFamily} from '../../../core/theme';
import {ReportRow} from '../components/ReportRow';
import {useReportImport} from '../hooks/useReportImport';

function Introduction() {
  return (
    <View style={styles.intro}>
      <View style={styles.icon}>
        <Feather name="file-text" size={31} color={colors.primary} />
      </View>
      <Text style={styles.title}>Mercado Pago</Text>
      <Text style={styles.text}>
        Descargá el reporte de Todas las transacciones y elegí el CSV. Vas a poder revisar
        cada importe neto antes de guardarlo.
      </Text>
      <Text style={styles.text}>
        El archivo se lee en este dispositivo. No necesitás vincular tu cuenta.
      </Text>
      <Text style={styles.hint}>ARS · CSV en UTF-8 · Hasta 2 MB y 5.000 filas</Text>
    </View>
  );
}

export function ReportImportScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const {report, selected, choose, toggle, selectPayments, clear, confirm, busy} =
    useReportImport();
  const rows = report?.movements || [];
  const canSelect = rows.some(row => !row.review);
  useEffect(() => {
    NativeModules.SecureScreen.enable();
    return () => NativeModules.SecureScreen.disable();
  }, []);

  const header = report ? (
    <View style={styles.intro}>
      <Text style={styles.title}>Revisá el reporte</Text>
      <Text style={styles.hint}>Mercado Pago · ARS</Text>
      <Text style={styles.text}>
        {rows.length} para elegir · {report.duplicates}{' '}
        {report.duplicates === 1 ? 'repetido' : 'repetidos'} · {report.omitted}{' '}
        {report.omitted === 1 ? 'omitido' : 'omitidos'}
      </Text>
      {!!report.omitted && (
        <Text style={styles.warning}>
          Se omitieron filas incompletas, importes nulos o inválidos, otras monedas y tipos de
          operación no compatibles.
        </Text>
      )}
      {!!rows.length && (
        <Text style={styles.hint}>
          Evitá los pases entre tus cuentas. Las devoluciones, los retiros, las transferencias
          identificadas y los posibles duplicados se marcan de a uno.
        </Text>
      )}
      <View style={styles.actions}>
        {selected.size ? (
          <Pressable onPress={clear} style={styles.action}>
            <Text style={styles.link}>Desmarcar todo</Text>
          </Pressable>
        ) : (
          canSelect && (
            <Pressable onPress={selectPayments} style={styles.action}>
              <Text style={styles.link}>Marcar pagos</Text>
            </Pressable>
          )
        )}
        <Pressable onPress={choose} style={styles.action}>
          <Text style={styles.link}>Elegir otro CSV</Text>
        </Pressable>
      </View>
    </View>
  ) : (
    <Introduction />
  );

  return (
    <View style={styles.page}>
      <Header title="Importar CSV" onBack={() => navigation.goBack()} />
      <FlatList
        data={rows}
        extraData={selected}
        keyExtractor={row => row.key}
        ListHeaderComponent={header}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        renderItem={({item}) => (
          <ReportRow
            movement={item}
            selected={selected.has(item.key)}
            onToggle={() => toggle(item.key)}
          />
        )}
      />
      <View style={[styles.footer, {paddingBottom: insets.bottom + 16}]}>
        {!report ? (
          <Button title="Elegir CSV" loading={busy} onPress={choose} icon="upload-file" />
        ) : selected.size ? (
          <Button
            title={`Importar selección · ${selected.size}`}
            loading={busy}
            onPress={confirm}
          />
        ) : (
          <Text style={styles.hint}>
            {busy
              ? 'Leyendo reporte…'
              : rows.length
              ? 'Elegí qué movimientos guardar.'
              : 'No hay movimientos nuevos para importar.'}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {flex: 1, backgroundColor: colors.backgroundDark},
  content: {paddingHorizontal: 20, paddingBottom: 24, gap: 9},
  intro: {gap: 14, paddingTop: 24, paddingBottom: 8},
  icon: {
    width: 68,
    height: 68,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.selection,
    marginBottom: 12,
  },
  title: {
    fontSize: 28,
    letterSpacing: -1,
    fontFamily: fontFamily.bold,
    color: colors.textPrimary,
  },
  text: {
    fontFamily: fontFamily.medium,
    color: colors.textPrimary,
    fontSize: 16,
    lineHeight: 24,
  },
  hint: {
    fontFamily: fontFamily.regular,
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
  },
  warning: {fontFamily: fontFamily.medium, color: colors.peach, fontSize: 14, lineHeight: 20},
  actions: {flexDirection: 'row', flexWrap: 'wrap', gap: 10},
  action: {
    paddingHorizontal: 16,
    minHeight: 46,
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: colors.primaryLight,
  },
  link: {color: colors.primary, fontFamily: fontFamily.bold, fontSize: 14},
  footer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderColor: colors.borderSubtle,
  },
});
