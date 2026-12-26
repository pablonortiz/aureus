import {getDatabase, closeDatabase} from '../../../../core/database';
import {useGmailStore} from '../useGmailStore';

import {memoryDatabase} from '../../../../../test/support/memoryDatabase';

let mockDatabase;
jest.mock('@op-engineering/op-sqlite', () => ({open: () => mockDatabase.database}));

beforeEach(() => {
  mockDatabase = memoryDatabase();
  getDatabase();
  mockDatabase.connection.exec("INSERT INTO platforms(name) VALUES('GitHub'),('Spotify')");
});

afterEach(() => {
  closeDatabase();
  mockDatabase.connection.close();
});

const store = useGmailStore.getState;

test('cambiar un alias conserva correo, asociaciones y estados aunque se reinicie la app', async () => {
  await store().addAccount('luna.demo@gmail.com', 'Personal');
  const [account] = store().accounts;
  expect(account.email_prefix).toBe('luna.demo');
  expect(account.label).toBe('Personal');
  expect(account.pendingCount).toBe(2);
  await store().setPlatformStatus(account.id, account.platforms[0].platform_id, 'created');
  await store().setAccountLabel(account.id, 'Viajes');
  closeDatabase();
  await store().loadAccounts();
  expect(store().accounts[0]).toMatchObject({
    label: 'Viajes',
    email_prefix: 'luna.demo',
    pendingCount: 1,
    createdCount: 1,
  });
  await store().deleteAccount(account.id);
  expect(
    mockDatabase.connection
      .prepare("SELECT * FROM app_settings WHERE key LIKE 'gmail_label_%'")
      .all(),
  ).toEqual([]);
});

test('se revierte la cuenta completa si no se puede asignar el catálogo', async () => {
  mockDatabase.connection.exec(
    "CREATE TRIGGER abort_insert BEFORE INSERT ON gmail_platform_status BEGIN SELECT RAISE(ABORT,'full'); END",
  );
  await expect(store().addAccount('demo', 'Alias')).rejects.toThrow('full');
  expect(mockDatabase.connection.prepare('SELECT * FROM gmail_accounts').all()).toEqual([]);
});

test('agregar una plataforma a todos respeta los estados anteriores', async () => {
  await store().addAccount('uno');
  await store().addAccount('dos');
  const [account] = store().accounts;
  await store().setPlatformStatus(account.id, account.platforms[0].platform_id, 'finished');
  await store().addPlatformToAll('GitHub');
  expect(store().accounts[0].finishedCount).toBe(1);
  await store().addPlatformToAll('Mapas');
  expect(store().accounts.map(entry => entry.totalCount)).toEqual([3, 3]);
});
