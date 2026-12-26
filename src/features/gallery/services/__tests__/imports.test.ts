import {useGalleryStore} from '../../store/useGalleryStore';
import {vaultService} from '../vaultService';

const mockExecute = jest.fn();
const mockRemove = jest.fn();
const mockTransaction = jest.fn();
jest.mock('../../../../core/database', () => ({
  getDatabase: () => ({execute: mockExecute, transaction: mockTransaction}),
}));
jest.mock('../vaultService', () => ({
  vaultService: {
    pickAndImport: jest.fn(),
    generateThumbnail: jest.fn(),
    removeOriginals: (uris: string[]) => mockRemove(uris),
  },
}));

const sample = {
  filename: 'demo.vault',
  vaultPath: '/vault/demo.vault',
  originalName: 'photo.jpg',
  mediaType: 'image' as const,
  fileSize: 10,
  deleted: false,
  contentUri: 'content://media/123',
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  mockTransaction.mockImplementation(async work => work({execute: mockExecute}));
  mockExecute.mockResolvedValue({rows: [], rowsAffected: 1, insertId: 1});
  mockRemove.mockResolvedValue(true);
  jest.mocked(vaultService.pickAndImport).mockResolvedValue([sample]);
});

afterEach(() => {
  jest.runOnlyPendingTimers();
  jest.useRealTimers();
});

test('deletion is offered only after the import commits', async () => {
  let committed = false;
  mockTransaction.mockImplementationOnce(async work => {
    await work({execute: mockExecute});
    expect(mockRemove).not.toHaveBeenCalled();
    committed = true;
  });
  await expect(useGalleryStore.getState().importFromPicker()).resolves.toBe(true);
  expect(committed).toBe(true);
  expect(mockRemove).toHaveBeenCalledWith([sample.contentUri]);
});

test('failed commit keeps originals and ends the progress indicator', async () => {
  mockTransaction.mockRejectedValueOnce(new Error('full'));
  await expect(useGalleryStore.getState().importFromPicker()).rejects.toThrow('full');
  expect(mockRemove).not.toHaveBeenCalled();
  expect(useGalleryStore.getState().importToast).toBeNull();
});

test('empty copies never reach the delete prompt', async () => {
  jest.mocked(vaultService.pickAndImport).mockResolvedValueOnce([{...sample, fileSize: 0}]);
  await expect(useGalleryStore.getState().importFromPicker()).rejects.toThrow();
  expect(mockRemove).not.toHaveBeenCalled();
});

test('declining original deletion is reported without undoing import', async () => {
  mockRemove.mockResolvedValueOnce(false);
  await expect(useGalleryStore.getState().importFromPicker()).resolves.toBe(false);
  expect(mockTransaction).toHaveBeenCalledTimes(1);
});

test('relocking clears selected files, search and cached thumbnails', () => {
  useGalleryStore.setState({
    isUnlocked: true,
    searchQuery: 'test',
    selectedIds: [1],
    currentFolderId: 6,
  });
  useGalleryStore.getState().lock();
  expect(useGalleryStore.getState()).toMatchObject({
    isUnlocked: false,
    selectedIds: [],
    searchQuery: '',
    currentFolderId: null,
    media: [],
  });
});

test('unknown source length prevents deletion but preserves the copy', async () => {
  jest
    .mocked(vaultService.pickAndImport)
    .mockResolvedValueOnce([{...sample, contentUri: null}]);
  await expect(useGalleryStore.getState().importFromPicker()).resolves.toBe(false);
  expect(mockTransaction).toHaveBeenCalledTimes(1);
  expect(mockRemove).not.toHaveBeenCalled();
});

test('a partial selection reports which count was saved and keeps all originals', async () => {
  jest.mocked(vaultService.pickAndImport).mockResolvedValueOnce([null, sample]);
  await expect(useGalleryStore.getState().importFromPicker()).rejects.toThrow('1 de 2');
  expect(mockTransaction).toHaveBeenCalledTimes(1);
  expect(mockRemove).not.toHaveBeenCalled();
});
