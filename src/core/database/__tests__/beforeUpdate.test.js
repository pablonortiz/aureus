import {mkdtempSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {memoryDatabase} from '../../../../test/support/memoryDatabase';
import {getDatabase, closeDatabase} from '..';
import {
  needsUpgrade,
  backupNeedsPin,
  verifyBackupPin,
  snapshotDatabase,
} from '../beforeUpdate';

const {DatabaseSync} = require('node:sqlite');
let mockStorage, folder;
jest.mock('@op-engineering/op-sqlite', () => ({open: () => mockStorage.database}));

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'aureus-test-'));
  mockStorage = memoryDatabase();
});
afterEach(() => {
  closeDatabase();
  mockStorage.connection.close();
  rmSync(folder, {recursive: true, force: true});
});

test('una instalación nueva no requiere el paso de resguardo', () => {
  expect(needsUpgrade()).toBe(false);
  getDatabase();
  expect(needsUpgrade()).toBe(false);
});

test.each(['app_pin', 'clipboard_pin'])(
  'puede verificar %s y copiar los datos antes de migrar',
  async key => {
    mockStorage.connection
      .exec(`CREATE TABLE app_settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
      INSERT INTO app_settings VALUES ('${key}','0061');
      CREATE TABLE sample(value TEXT);
      INSERT INTO sample VALUES('Texto de prueba')`);
    const file = join(folder, "prueba 'anterior'.db");
    expect(needsUpgrade()).toBe(true);
    expect(backupNeedsPin()).toBe(true);
    expect(verifyBackupPin('1234')).toBe(false);
    expect(verifyBackupPin('0061')).toBe(true);
    await snapshotDatabase(file);
    expect(needsUpgrade()).toBe(true);
    getDatabase();
    expect(needsUpgrade()).toBe(false);
    const copy = new DatabaseSync(file, {readOnly: true});
    try {
      expect(copy.prepare('SELECT key FROM app_settings').get().key).toBe(key);
      expect(copy.prepare('SELECT value FROM sample').get().value).toBe('Texto de prueba');
      expect(
        copy.prepare("SELECT * FROM sqlite_master WHERE name='clipboard_pins'").all(),
      ).toEqual([]);
      expect(copy.prepare('PRAGMA integrity_check').get().integrity_check).toBe('ok');
    } finally {
      copy.close();
    }
  },
);

test('un destino inválido no migra, cierra ni borra la base anterior', async () => {
  mockStorage.connection.exec(
    'CREATE TABLE app_settings(key TEXT PRIMARY KEY,value TEXT NOT NULL)',
  );
  expect(needsUpgrade()).toBe(true);
  expect(backupNeedsPin()).toBe(false);
  expect(verifyBackupPin('')).toBe(false);
  await expect(snapshotDatabase(join(folder, 'no-existe', 'archivo.db'))).rejects.toThrow();
  expect(needsUpgrade()).toBe(true);
});
