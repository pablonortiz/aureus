import {parseReport} from '../mercadoPago';

const header =
  'SOURCE_ID;TRANSACTION_TYPE;SETTLEMENT_NET_AMOUNT;SETTLEMENT_CURRENCY;SETTLEMENT_DATE;DESCRIPTION;PAYMENT_METHOD_TYPE';
const payment =
  '000851;SETTLEMENT;26.61;ARS;2026-09-21T09:44:22.100-0300;"Café; con leche";credit_card';
const report = (...rows: string[]) => parseReport([header, ...rows].join('\r\n'));

test('toma el neto en ARS, conserva la fecha del reporte y lee celdas entrecomilladas', () => {
  const {movements, omitted} = report(payment);
  expect(movements).toHaveLength(1);
  expect(movements[0]).toMatchObject({
    date: '2026-09-21',
    cents: 2661,
    title: 'Café; con leche',
    review: false,
  });
  expect(omitted).toBe(0);
});

test('trata una devolución y un pago del mismo origen como eventos distintos', () => {
  const refund = payment.replace('SETTLEMENT', 'REFUND').replace('26.61', '-19,48');
  const result = report(payment, payment, refund);
  expect(result.duplicates).toBe(1);
  expect(result.movements.map(movement => movement.cents)).toEqual([2661, -1948]);
  expect(result.movements[1].review).toBe(true);
});

test('no sugiere seleccionar transferencias ni retiros en lote', () => {
  const transfer = payment.replace('credit_card', 'bank_transfer');
  const withdrawal = payment.replace('000851;SETTLEMENT', '781;WITHDRAWAL');
  expect(report(transfer, withdrawal).movements.map(row => row.review)).toEqual([true, true]);
});

test.each(['12.345', '0', '+0,00', '3e2', 'abc', '999999999999999999.91', '4,385.67'])(
  'omite montos ambiguos o no representables %s',
  amount => {
    expect(report(payment.replace('26.61', amount)).omitted).toBe(1);
  },
);

test('una moneda, fecha, identificador o clase no soportada se informa sin cargarla', () => {
  const result = report(
    payment.replace('ARS', 'USD'),
    payment.replace('09-21', '02-30'),
    payment.replace('000851', ''),
    payment.replace('SETTLEMENT', 'UNK'),
  );
  expect(result).toMatchObject({omitted: 4, movements: []});
});

test('lee el formato de fecha corta con BOM, columnas cambiadas y separador coma', () => {
  const csv =
    '\uFEFFTRANSACTION_TYPE,SETTLEMENT_DATE_SHORT,SETTLEMENT_CURRENCY,SETTLEMENT_NET_AMOUNT,SOURCE_ID\nSETTLEMENT,2024-02-29,ARS,"-1,24",802';
  expect(parseReport(csv).movements[0]).toMatchObject({date: '2024-02-29', cents: -124});
});

test.each([
  '',
  'Monto,Dia\n11,22',
  header + ';SOURCE_ID\n' + payment + ';000',
  header + '\n"a',
])('rechaza archivos incompatibles (%#)', text => {
  expect(() => parseReport(text)).toThrow();
});

test('no usa el valor bruto en lugar del neto ni la moneda de compra', () => {
  expect(() =>
    parseReport(header.replaceAll('SETTLEMENT_', 'TRANSACTION_') + '\n' + payment),
  ).toThrow();
});
