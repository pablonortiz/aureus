import {getDatabase, closeDatabase} from '..';
import {checkPin, replacePin, removePin} from '../pin';
import {memoryDatabase} from '../../../../test/support/memoryDatabase';

let mockStorage;
jest.mock('@op-engineering/op-sqlite', () => ({open: () => mockStorage.database}));

beforeEach(() => {
  mockStorage = memoryDatabase();
  getDatabase();
  checkPin('0224', true);
});

afterEach(() => {
  closeDatabase();
  mockStorage.connection.close();
});

test('una clave incorrecta o incompleta no modifica la existente', () => {
  expect(replacePin('0101', '3333')).toBe(false);
  expect(replacePin('0224', '3')).toBe(false);
  expect(replacePin('0224', 'X000')).toBe(false);
  expect(removePin('0101')).toBe(false);
  expect(checkPin('0224', false)).toBe(true);
});

test('el cambio de PIN comprueba el valor actual al guardar', () => {
  expect(replacePin('0224', '0099')).toBe(true);
  expect(replacePin('0224', '7777')).toBe(false);
  expect(checkPin('0099', false)).toBe(true);
  expect(removePin('0099')).toBe(true);
  expect(checkPin('0099', false)).toBe(false);
});

test.each([
  "INSERT INTO gallery_media(filename,original_name,vault_path,media_type,trashed_at) VALUES ('demo.vault','demo','demo','image','2022-01-01')",
  "INSERT INTO gallery_folders(name) VALUES('Viajes')",
  "INSERT INTO clipboard_links(title,url,is_private) VALUES('demo','',1)",
  "INSERT INTO clipboard_folders(name,is_private) VALUES('demo',1)",
  "INSERT INTO clipboard_tags(name,is_private) VALUES('demo',1)",
  "INSERT INTO app_settings(key,value) VALUES('clipboard_pin','0024')",
])('conserva el PIN si hay datos protegidos (%#)', statement => {
  mockStorage.connection.exec(statement);
  expect(removePin('0224')).toBe(false);
  expect(checkPin('0224', false)).toBe(true);
});
