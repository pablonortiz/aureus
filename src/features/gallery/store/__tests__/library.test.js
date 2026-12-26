import {memoryDatabase} from '../../../../../test/support/memoryDatabase';
import {getDatabase, closeDatabase} from '../../../../core/database';
import {useGalleryStore} from '../useGalleryStore';

let mockDatabase;
jest.mock('@op-engineering/op-sqlite', () => ({open: () => mockDatabase.database}));
jest.mock('../../services/vaultService', () => ({vaultService: {cleanupFiles: jest.fn()}}));
const gallery = useGalleryStore.getState;

beforeEach(() => {
  mockDatabase = memoryDatabase();
  getDatabase();
  mockDatabase.connection.exec(`
    INSERT INTO gallery_folders (id,name) VALUES (32,'Mañana');
    INSERT INTO gallery_media (id,filename,original_name,vault_path,media_type,folder_id,notes,is_favorite,trashed_at,file_size)
    VALUES (1,'1.vault','Casa.jpg','/1','image',32,'Árbol',1,NULL,10),
           (2,'2.vault','VIDEO.mp4','/2','video',NULL,NULL,0,NULL,50),
           (3,'3.vault','Old.jpg','/3','image',NULL,NULL,1,'2020-01-01',11);
    INSERT INTO gallery_media_categories (media_id,category_id) VALUES (1,1),(1,2);
  `);
  useGalleryStore.setState({isUnlocked: true, sortBy: 'date'});
});

afterEach(() => {
  gallery().lock();
  closeDatabase();
  mockDatabase.connection.close();
});

test('Fotos abarca álbumes y archivos sueltos, sin repetir archivos con dos categorías', async () => {
  await gallery().loadMedia(null);
  expect(gallery().media.map(file => file.id)).toEqual([2, 1]);
  expect(gallery().media[1].categories).toHaveLength(2);
  await gallery().loadMedia(32);
  expect(gallery().media.map(file => file.id)).toEqual([1]);
});

test.each([
  ['casa', 1],
  ['arbol', 1],
  ['maNana', 1],
  ['capturas', 1],
  ['video', 2],
])('busca %s en el nombre, notas, álbum o etiquetas', async (term, id) => {
  useGalleryStore.setState({searchQuery: term});
  await gallery().loadMedia();
  expect(gallery().media.map(file => file.id)).toEqual([id]);
});

test('bloquear durante una lectura descarta toda la información que llega después', async () => {
  const pending = [
    gallery().loadMedia(),
    gallery().loadFolders(),
    gallery().loadTrash(),
    gallery().loadCategories(),
  ];
  gallery().lock();
  await Promise.all(pending);
  expect(gallery()).toMatchObject({
    media: [],
    folders: [],
    categories: [],
    trashedMedia: [],
    loading: false,
  });
});

test('favoritos masivos se aplican a todos sin invertir los que ya lo eran', async () => {
  await gallery().favoriteMedia([1, 2], true);
  useGalleryStore.setState({showFavoritesOnly: true});
  await gallery().loadMedia();
  expect(gallery().media).toHaveLength(2);
  await gallery().favoriteMedia([1, 2], false);
  expect(gallery().media).toHaveLength(0);
});

test('quitar un álbum mantiene sus archivos y restaurar recupera una foto antigua', async () => {
  await gallery().deleteFolder(32);
  await gallery().loadTrash();
  expect(gallery().trashedMedia.map(file => file.id)).toEqual([3]);
  await gallery().restoreMedia([3]);
  await gallery().loadMedia(null);
  expect(gallery().media).toHaveLength(3);
  expect(gallery().media.find(file => file.id === 1).folder_id).toBeNull();
});

test('un error al cambiar categorías mantiene las etiquetas anteriores', async () => {
  await expect(gallery().assignCategories(1, [3, 99999])).rejects.toThrow();
  const rows = mockDatabase.connection
    .prepare('SELECT category_id FROM gallery_media_categories ORDER BY category_id')
    .all();
  expect(rows).toEqual([{category_id: 1}, {category_id: 2}]);
});
