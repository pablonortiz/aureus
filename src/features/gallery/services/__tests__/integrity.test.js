import {memoryDatabase} from '../../../../../test/support/memoryDatabase';
import {getDatabase, closeDatabase} from '../../../../core/database';
import {checkLibrary} from '../integrity';

let mockStorage;
const mockList = jest.fn();
jest.mock('@op-engineering/op-sqlite', () => ({open: () => mockStorage.database}));
jest.mock('../vaultService', () => ({vaultService: {listFiles: () => mockList()}}));

beforeEach(() => {
  mockStorage = memoryDatabase();
  getDatabase();
  mockStorage.connection.exec(`
    INSERT INTO gallery_media(filename,vault_path,original_name,media_type,file_size,trashed_at)
    VALUES ('demo.vault','/data/data/com.aureus/files/vault/demo.vault','a.jpg','image',45,NULL),
      ('trash.vault','/data/user/0/com.aureus/files/vault/trash.vault','b.mp4','video',900,'2020-01-01');
  `);
});
afterEach(() => {
  closeDatabase();
  mockStorage.connection.close();
});

const photo = {path: '/data/user/0/com.aureus/files/vault/demo.vault', size: 45};
const video = {path: '/data/user/0/com.aureus/files/vault/trash.vault', size: 900};

test('incluye la papelera y solo lee, incluso si las rutas usan alias de Android', async () => {
  mockList.mockResolvedValueOnce([photo, video]);
  const changes = () =>
    mockStorage.connection.prepare('SELECT total_changes() AS total').get().total;
  const before = changes();
  expect(await checkLibrary()).toEqual({
    total: 2,
    trashed: 1,
    missing: 0,
    changed: 0,
    unchecked: 0,
    unlinked: 0,
    databaseOk: true,
  });
  expect(changes()).toBe(before);
});

test('distingue un archivo sin ficha, uno vacío y uno faltante', async () => {
  mockList.mockResolvedValueOnce([
    {...video, size: 0},
    {...photo, path: '/legacy/extra.vault'},
  ]);
  expect(await checkLibrary()).toMatchObject({missing: 1, changed: 1, unlinked: 1});
});

test('si falta el tamaño histórico, informa que no se pudo comparar', async () => {
  mockStorage.connection.exec(
    "UPDATE gallery_media SET file_size=0 WHERE filename='demo.vault'",
  );
  mockList.mockResolvedValueOnce([photo, {...video, size: 901}]);
  expect(await checkLibrary()).toMatchObject({missing: 0, changed: 1, unchecked: 1});
});

test('una falla de lectura no equivale a una Biblioteca vacía', async () => {
  mockList.mockRejectedValueOnce(new Error('sin acceso'));
  await expect(checkLibrary()).rejects.toThrow('sin acceso');
});

test('avisa si hay relaciones rotas en la base', async () => {
  mockStorage.connection.exec(
    'PRAGMA foreign_keys=OFF; UPDATE gallery_media SET folder_id=88; PRAGMA foreign_keys=ON',
  );
  mockList.mockResolvedValueOnce([photo, video]);
  expect(await checkLibrary()).toMatchObject({databaseOk: false});
});
