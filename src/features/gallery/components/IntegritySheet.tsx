import React, {useEffect, useState} from 'react';
import {ActivityIndicator, StyleSheet, Text, View} from 'react-native';
import {ActionSheet} from '../../../core/components/ActionSheet';
import {colors, fontFamily} from '../../../core/theme';
import {checkLibrary} from '../services/integrity';

type Report = Awaited<ReturnType<typeof checkLibrary>>;

function Summary({report}: {report: Report}) {
  const {databaseOk, total, trashed, missing, changed, unlinked, unchecked} = report;
  const warning = !databaseOk || missing + changed + unlinked + unchecked > 0;
  const rows = [
    ['Base local', databaseOk ? 'Sin errores detectados' : 'Revisar'],
    ['Archivos registrados', total],
    ['En la papelera', trashed],
    ['Faltantes o duplicados', missing],
    ['Vacíos o de otro tamaño', changed],
    ['Sin tamaño de referencia', unchecked],
    ['Sin registro', unlinked],
  ];
  return (
    <>
      <Text style={[styles.status, warning && styles.warning]}>
        {warning ? 'Hay datos para revisar' : 'Sin diferencias detectadas'}
      </Text>
      {rows.map(([label, value]) => (
        <View key={label} style={styles.row}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.value}>{value}</Text>
        </View>
      ))}
      <Text style={styles.note}>
        Se compararon rutas y tamaños, incluida la papelera. El contenido no se abrió. Esta
        revisión no crea una copia de seguridad.
      </Text>
    </>
  );
}

export function IntegritySheet({onClose}: {onClose: () => void}) {
  const [report, setReport] = useState<Report | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let closed = false;
    checkLibrary()
      .then(result => {
        if (!closed) setReport(result);
      })
      .catch(() => {
        if (!closed) setFailed(true);
      });
    return () => {
      closed = true;
    };
  }, []);
  return (
    <ActionSheet onClose={onClose} title="Verificar archivos" actions={[]}>
      {failed ? (
        <Text style={styles.note}>No se pudo completar la revisión. Volvé a intentarlo.</Text>
      ) : report ? (
        <Summary report={report} />
      ) : (
        <ActivityIndicator style={styles.loader} color={colors.primary} />
      )}
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  loader: {marginVertical: 46},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 10,
  },
  status: {
    fontSize: 17,
    fontFamily: fontFamily.semiBold,
    color: colors.successGreen,
    marginBottom: 14,
  },
  warning: {color: colors.peach},
  label: {
    fontFamily: fontFamily.regular,
    fontSize: 15,
    color: colors.textSecondary,
    flexShrink: 1,
  },
  value: {
    fontFamily: fontFamily.medium,
    fontSize: 15,
    color: colors.textPrimary,
    flexShrink: 1,
    textAlign: 'right',
  },
  note: {
    fontSize: 14,
    lineHeight: 21,
    fontFamily: fontFamily.regular,
    color: colors.textSecondary,
    marginVertical: 16,
  },
});
