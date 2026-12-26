import {useMemo, useState} from 'react';
import {Alert, NativeModules} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {Report} from '../services/mercadoPago';
import {reviewReport, saveMovements} from '../services/reportImport';

export function useReportImport() {
  const navigation = useNavigation();
  const [report, setReport] = useState<Report | null>(null);
  const [selected, setSelected] = useState(new Set<string>());
  const [busy, setBusy] = useState(false);
  const chosen = useMemo(
    () => report?.movements.filter(row => selected.has(row.key)) || [],
    [report, selected],
  );

  async function choose() {
    if (busy) return;
    setBusy(true);
    try {
      const text = await NativeModules.ReportPicker.choose();
      if (text === null) return;
      setReport(await reviewReport(text));
      setSelected(new Set());
    } catch (error) {
      Alert.alert(
        'No se pudo abrir el reporte',
        error instanceof Error ? error.message : 'Revisá el archivo y volvé a intentar.',
      );
    } finally {
      setBusy(false);
    }
  }

  function toggle(key: string) {
    setSelected(previous => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function selectPayments() {
    const payments = new Set<string>();
    for (const row of report?.movements || []) if (!row.review) payments.add(row.key);
    setSelected(payments);
  }

  async function save() {
    setBusy(true);
    try {
      await saveMovements(chosen);
      if (navigation.isFocused()) navigation.goBack();
      Alert.alert(
        'Importación completada',
        `Movimientos guardados en Finanzas · ${chosen.length}`,
      );
    } catch {
      Alert.alert(
        'No se guardó el lote',
        'Volvé a abrir el reporte para revisar los duplicados.',
      );
    } finally {
      setBusy(false);
    }
  }

  function confirm() {
    if (!chosen.length || busy) return;
    const reviews = chosen.filter(row => row.review).length;
    const warning = reviews
      ? ` Hay ${reviews} para revisar, como transferencias o posibles duplicados.`
      : '';
    Alert.alert(
      `¿Importar ${chosen.length} ${chosen.length === 1 ? 'movimiento' : 'movimientos'}?`,
      `Se sumarán al saldo como confirmados.${warning} Excluí los pases entre tus cuentas.`,
      [
        {text: 'Cancelar', style: 'cancel'},
        {text: 'Importar', onPress: save},
      ],
    );
  }

  return {
    report,
    selected,
    busy,
    choose,
    toggle,
    selectPayments,
    clear: () => setSelected(new Set()),
    confirm,
  };
}
