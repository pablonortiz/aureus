import {getDatabase, closeDatabase} from '../../../../core/database';
import {memoryDatabase} from '../../../../../test/support/memoryDatabase';
import {reviewReport, saveMovements} from '../reportImport';

let mockStorage;
jest.mock('@op-engineering/op-sqlite', () => ({open: () => mockStorage.database}));

const report = [
  'SOURCE_ID,TRANSACTION_TYPE,SETTLEMENT_NET_AMOUNT,SETTLEMENT_CURRENCY,SETTLEMENT_DATE_SHORT,DESCRIPTION',
  '11,SETTLEMENT,-2.25,ARS,2026-03-02,Almuerzo',
  '12,SETTLEMENT,5.20,ARS,2026-03-03,Venta',
].join('\n');

beforeEach(() => {
  mockStorage = memoryDatabase();
  getDatabase();
});
afterEach(() => {
  closeDatabase();
  mockStorage.connection.close();
});

const query = statement => mockStorage.connection.prepare(statement).all();
const transactions = () =>
  query('SELECT amount,title,type,currency,status FROM finance_transactions ORDER BY id');

test('la vista previa no modifica el saldo y solo se importan filas confirmadas', async () => {
  const preview = await reviewReport(report);
  expect(transactions()).toEqual([]);
  await saveMovements([preview.movements[0]]);
  expect(transactions()).toEqual([
    {amount: 2.25, title: 'Almuerzo', type: 'expense', currency: 'ARS', status: 'confirmed'},
  ]);
  const next = await reviewReport(report);
  expect(next.duplicates).toBe(1);
  expect(next.movements).toHaveLength(1);
  await saveMovements(next.movements);
  expect(transactions()[1]).toMatchObject({amount: 5.2, type: 'income'});
});

test('si coincide día, importe y signo con una carga manual, exige revisarla', async () => {
  mockStorage.connection.exec(
    "INSERT INTO finance_transactions(title,amount,type,date) VALUES ('Existente',2.25,'expense','2026-03-02 10:40:00')",
  );
  const preview = await reviewReport(report);
  expect(preview.movements.map(row => row.possibleDuplicate)).toEqual([true, false]);
  expect(preview.movements[0].review).toBe(true);
  expect(transactions()).toHaveLength(1);
});

test('un conflicto en la última fila revierte el lote sin duplicar registros', async () => {
  const {movements} = await reviewReport(report);
  await saveMovements([movements[1]]);
  await expect(saveMovements(movements)).rejects.toThrow();
  expect(transactions()).toHaveLength(1);
  expect(query('SELECT * FROM finance_imports')).toHaveLength(1);
});

test('si se borra deliberadamente el movimiento puede volver a importarse', async () => {
  const {movements} = await reviewReport(report);
  await saveMovements(movements);
  mockStorage.connection.exec('DELETE FROM finance_transactions WHERE id=1');
  expect((await reviewReport(report)).movements).toHaveLength(1);
});
