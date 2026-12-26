import {getDatabase, closeDatabase} from '../../../../core/database';
import {memoryDatabase} from '../../../../../test/support/memoryDatabase';
import {useFinanceStore} from '../useFinanceStore';

let mockStorage;
jest.mock('@op-engineering/op-sqlite', () => ({open: () => mockStorage.database}));

beforeEach(() => {
  mockStorage = memoryDatabase();
  getDatabase();
  const today = new Date();
  mockStorage.connection
    .prepare(
      `INSERT INTO finance_recurring
    (id,title,amount,currency,day_of_month,frequency,start_month,start_year,total_installments)
    VALUES (1,'Equipo',1200,'ARS',1,'installment',?,?,1)`,
    )
    .run(today.getMonth() + 1, today.getFullYear());
  mockStorage.connection.exec(
    'INSERT INTO finance_recurring_categories SELECT 1,id FROM finance_categories LIMIT 1',
  );
});
afterEach(() => {
  closeDatabase();
  mockStorage.connection.close();
});

const query = statement => mockStorage.connection.prepare(statement).all();
const generate = () => useFinanceStore.getState().generatePendingTransactions();

test('la última cuota desactiva el plan y conserva categorías e historial', async () => {
  await generate();
  await generate();
  expect(query('SELECT title,is_active FROM finance_recurring')).toEqual([
    {title: 'Equipo', is_active: 0},
  ]);
  expect(query('SELECT * FROM finance_recurring_categories')).toHaveLength(1);
  expect(query('SELECT * FROM finance_transaction_categories')).toHaveLength(1);
  expect(query('SELECT title FROM finance_transactions')).toEqual([{title: 'Equipo (1/1)'}]);
});

test('si no se puede enlazar la categoría, se revierte la cuota completa', async () => {
  mockStorage.connection.exec(
    "CREATE TRIGGER no_category BEFORE INSERT ON finance_transaction_categories BEGIN SELECT RAISE(ABORT, 'failure'); END",
  );
  await expect(generate()).rejects.toThrow('failure');
  expect(query('SELECT * FROM finance_transactions')).toEqual([]);
  expect(query('SELECT is_active FROM finance_recurring')).toEqual([{is_active: 1}]);
});
