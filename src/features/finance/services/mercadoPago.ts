import {parse} from 'papaparse';

export interface Movement {
  key: string;
  title: string;
  operation: string;
  date: string;
  cents: number;
  review: boolean;
  possibleDuplicate: boolean;
}

export interface Report {
  movements: Movement[];
  omitted: number;
  duplicates: number;
}

const operations = new Map([
  ['SETTLEMENT', 'Pago'],
  ['REFUND', 'Devolución'],
  ['CHARGEBACK', 'Contracargo'],
  ['CHARGEBACK_CANCEL', 'Reversión de contracargo'],
  ['DISPUTE', 'Reclamo'],
  ['WITHDRAWAL', 'Retiro a otra cuenta'],
  ['WITHDRAWAL_CANCEL', 'Retiro cancelado'],
  ['PAYOUT', 'Extracción'],
  ['CASHBACK', 'Reintegro'],
]);

function readAmount(value: string) {
  const match = value.match(/^([-+]?)(\d+)(?:[.,](\d{1,2}))?$/);
  if (!match) return null;
  const cents = Number(match[2] + (match[3] || '').padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || !cents || cents > Number.MAX_SAFE_INTEGER / 100)
    return null;
  return match[1] === '-' ? -cents : cents;
}

function readDate(value: string) {
  const match = value.match(
    /^(\d{4}-\d{2}-\d{2})(?:T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d\d:?\d\d))?$/,
  );
  if (!match) return null;
  const date = new Date(match[1] + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === match[1]
    ? match[1]
    : null;
}

function indexColumns(header: string[]) {
  const columns = new Map(header.map((name, index) => [name.trim().toUpperCase(), index]));
  const required = [
    'SOURCE_ID',
    'TRANSACTION_TYPE',
    'SETTLEMENT_NET_AMOUNT',
    'SETTLEMENT_CURRENCY',
  ];
  if (
    columns.size !== header.length ||
    !required.every(field => columns.has(field)) ||
    (!columns.has('SETTLEMENT_DATE') && !columns.has('SETTLEMENT_DATE_SHORT'))
  ) {
    throw new Error(
      'Faltan columnas o hay encabezados repetidos. Elegí el CSV de Todas las transacciones de Mercado Pago.',
    );
  }
  return columns;
}

function readMovement(cells: string[], columns: Map<string, number>): Movement | null {
  const field = (name: string) => cells[columns.get(name) ?? -1]?.trim() || '';
  const source = field('SOURCE_ID');
  const type = field('TRANSACTION_TYPE').toUpperCase();
  const operation = operations.get(type);
  const cents = readAmount(field('SETTLEMENT_NET_AMOUNT'));
  const date = readDate(field('SETTLEMENT_DATE_SHORT') || field('SETTLEMENT_DATE'));
  if (
    !source ||
    source.length > 100 ||
    !operation ||
    !date ||
    !cents ||
    field('SETTLEMENT_CURRENCY') !== 'ARS'
  )
    return null;
  const transfer = field('PAYMENT_METHOD_TYPE').toLowerCase() === 'bank_transfer';
  return {
    key: `mp:${type}:${source}`,
    title:
      field('DESCRIPTION').replace(/\s+/g, ' ').slice(0, 130) ||
      `${operation} · Mercado Pago`,
    operation: transfer ? 'Transferencia' : operation,
    date,
    cents,
    review: type !== 'SETTLEMENT' || transfer,
    possibleDuplicate: false,
  };
}

export function parseReport(text: string): Report {
  const result = parse<string[]>(text, {
    skipEmptyLines: 'greedy',
    delimitersToGuess: [',', ';', '\t'],
    preview: 5002,
  });
  if (result.errors.length || result.data.length < 2)
    throw new Error('Revisá que sea un CSV UTF-8 con encabezados y datos.');
  if (result.data.length > 5001)
    throw new Error('Elegí un período más corto, de hasta 5.000 filas.');
  const [header, ...rows] = result.data;
  const columns = indexColumns(header);
  const seen = new Set<string>();
  const report: Report = {movements: [], omitted: 0, duplicates: 0};
  for (const cells of rows) {
    const movement = cells.length === header.length ? readMovement(cells, columns) : null;
    if (!movement) report.omitted++;
    else if (seen.has(movement.key)) report.duplicates++;
    else {
      seen.add(movement.key);
      report.movements.push(movement);
    }
  }
  return report;
}
