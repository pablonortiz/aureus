import {getDatabase, closeDatabase} from '..';

const {DatabaseSync} = require('node:sqlite');
let mockConnection;

jest.mock('@op-engineering/op-sqlite', () => ({
  open: () => ({
    executeSync: (statement, params = []) => ({
      rows: mockConnection.prepare(statement).all(...params),
    }),
    close: jest.fn(),
  }),
}));

beforeEach(() => {
  mockConnection = new DatabaseSync(':memory:');
  getDatabase();
  closeDatabase();
});

afterEach(() => {
  closeDatabase();
  mockConnection.close();
});

function rows(statement) {
  return mockConnection.prepare(statement).all();
}

test('a custom finance category and its associations survive reopening', () => {
  mockConnection.exec(`
    UPDATE finance_categories SET name = 'Viajes' WHERE name = 'Amors';
    INSERT INTO finance_transactions (id,title,amount,type) VALUES (7,'Bus',1,'expense');
    INSERT INTO finance_transaction_categories SELECT 7,id FROM finance_categories WHERE name='Viajes';
  `);
  getDatabase();
  expect(
    rows(`SELECT name FROM finance_categories JOIN finance_transaction_categories
    ON category_id=id WHERE transaction_id=7`),
  ).toEqual([{name: 'Viajes'}]);
});

test('renaming a clipboard folder and unfiling a note survive reopening', () => {
  mockConnection.exec(`
    INSERT INTO clipboard_categories(id,name) VALUES(14,'Antes');
    INSERT INTO clipboard_links(title,url,category_id) VALUES('Nota','',14);
    ALTER TABLE clipboard_links DROP COLUMN folder_id;
  `);
  getDatabase();
  expect(rows('SELECT folder_id FROM clipboard_links')[0].folder_id).toBeTruthy();
  closeDatabase();
  mockConnection.exec(`
    UPDATE clipboard_folders SET name='Después' WHERE name='Antes';
    UPDATE clipboard_links SET folder_id=NULL;
  `);
  getDatabase();
  expect(rows("SELECT name FROM clipboard_folders WHERE name='Antes'")).toEqual([]);
  expect(rows('SELECT folder_id FROM clipboard_links')).toEqual([{folder_id: null}]);
});

function legacyGmail() {
  mockConnection.exec(`
    ALTER TABLE gmail_platform_status DROP COLUMN status;
    INSERT INTO gmail_accounts(id,email_prefix) VALUES(1,'demo');
    INSERT INTO platforms(id,name) VALUES(1,'Uno'),(2,'Dos');
    INSERT INTO gmail_platform_status(gmail_id,platform_id,is_registered) VALUES(1,1,1),(1,2,0);
  `);
}

test('a failed Gmail backfill rolls back and can be retried', () => {
  legacyGmail();
  mockConnection.exec(`CREATE TRIGGER reject_migration BEFORE UPDATE ON gmail_platform_status
      BEGIN SELECT RAISE(ABORT,'write failed'); END;`);
  expect(getDatabase).toThrow('write failed');
  expect(
    rows("SELECT name FROM pragma_table_info('gmail_platform_status') WHERE name='status'"),
  ).toHaveLength(0);
  mockConnection.exec('DROP TRIGGER reject_migration');
  getDatabase();
  expect(rows('SELECT status FROM gmail_platform_status ORDER BY id')).toEqual([
    {status: 'finished'},
    {status: 'pending'},
  ]);
  closeDatabase();
  mockConnection.exec(
    "UPDATE gmail_platform_status SET status='created' WHERE platform_id=1",
  );
  getDatabase();
  expect(rows('SELECT status FROM gmail_platform_status WHERE platform_id=1')).toEqual([
    {status: 'created'},
  ]);
  expect(rows('PRAGMA foreign_key_check')).toEqual([]);
});

test('coexisting legacy and current PIN values do not overwrite each other', () => {
  mockConnection.exec(
    "INSERT INTO app_settings VALUES('app_pin','2468'),('clipboard_pin','5432')",
  );
  getDatabase();
  expect(rows("SELECT value FROM app_settings WHERE key LIKE '%_pin' ORDER BY key")).toEqual([
    {value: '2468'},
    {value: '5432'},
  ]);
});

test('fijar una nota no cambia su contenido y su marca se elimina con ella', () => {
  mockConnection.exec(`
    INSERT INTO clipboard_links (id,title,url,type,content,is_private) VALUES (37,'Uno','','note','texto',1);
    INSERT INTO clipboard_pins (link_id) VALUES (37);
  `);
  getDatabase();
  expect(
    rows('SELECT content, is_private FROM clipboard_links JOIN clipboard_pins ON link_id=id'),
  ).toEqual([{content: 'texto', is_private: 1}]);
  mockConnection.exec('DELETE FROM clipboard_links WHERE id=37');
  expect(rows('SELECT * FROM clipboard_pins')).toEqual([]);
});
