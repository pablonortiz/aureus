import {useSourceFinderStore} from '../useSourceFinderStore';
import {searchImage} from '../../services/sauceNaoService';
import {getDatabase} from '../../../../core/database';
import {fetchTweet} from '../../services/fxTwitterService';

jest.mock('../../services/fxTwitterService');
jest.mock('../../services/sauceNaoService');
jest.mock('../../../../core/database', () => {
  const execute = jest.fn();
  const database = {
    execute,
    transaction: (work: Function) => work({execute}),
  };
  return {getDatabase: () => database};
});

const execute = jest.mocked(getDatabase().execute);
const photo = {url: 'https://example.org/test.jpg', width: 30, height: 40};

beforeEach(() => {
  jest.clearAllMocks();
  execute.mockResolvedValue({insertId: 12, rows: [], rowsAffected: 1});
  useSourceFinderStore.setState({apiKey: 'sample'});
  jest.mocked(fetchTweet).mockResolvedValue({
    tweetId: '77',
    text: '',
    authorName: '',
    authorAvatar: '',
    photos: [photo],
  });
});

test('service failures are not stored as empty successes', async () => {
  jest.mocked(searchImage).mockRejectedValueOnce(new Error('Límite alcanzado'));
  await expect(useSourceFinderStore.getState().searchTweet('example')).rejects.toThrow(
    'Límite',
  );
  expect(execute).not.toHaveBeenCalled();
  expect(useSourceFinderStore.getState().searching).toBe(false);
});

test('successful searches without matches still have a history entry', async () => {
  jest.mocked(searchImage).mockResolvedValueOnce([]);
  await expect(useSourceFinderStore.getState().searchTweet('example')).resolves.toBe(12);
  expect(execute).toHaveBeenCalledWith(
    expect.stringContaining('INSERT INTO source_finder_searches'),
    expect.any(Array),
  );
});

test('a partial failure keeps the original photo order and successful results', async () => {
  jest.useFakeTimers();
  try {
    const other = {...photo, url: 'https://example.org/second.jpg'};
    jest.mocked(fetchTweet).mockResolvedValueOnce({
      tweetId: '88',
      text: '',
      authorName: '',
      authorAvatar: '',
      photos: [photo, other],
    });
    jest
      .mocked(searchImage)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce([
        {
          similarity: 80,
          sourceUrl: null,
          sourceName: 'Art',
          sourceTitle: null,
          thumbnailUrl: null,
          indexName: null,
          creators: null,
        },
      ]);
    const search = useSourceFinderStore.getState().searchTweet('example');
    await jest.advanceTimersByTimeAsync(5000);
    await expect(search).resolves.toBe(12);
    const images = execute.mock.calls.filter(([statement]) =>
      statement.includes('INSERT INTO source_finder_images'),
    );
    expect(images.map(([, values]) => values)).toEqual([
      [12, photo.url, 1],
      [12, other.url, 0],
    ]);
    expect(execute).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO source_finder_results'),
      expect.arrayContaining([other.url, 'Art']),
    );
  } finally {
    jest.useRealTimers();
  }
});

test('a write failure does not report success', async () => {
  jest.mocked(searchImage).mockResolvedValueOnce([]);
  execute.mockRejectedValueOnce(new Error('disk full'));
  await expect(useSourceFinderStore.getState().searchTweet('example')).rejects.toThrow(
    'disk full',
  );
  expect(useSourceFinderStore.getState().searching).toBe(false);
});

test('reintentar una foto fallida conserva las demás y no genera otra búsqueda', async () => {
  jest.mocked(searchImage).mockResolvedValueOnce([]);
  await useSourceFinderStore.getState().retryImage(12, photo.url);
  expect(searchImage).toHaveBeenCalledWith(photo.url, 'sample');
  expect(execute).toHaveBeenCalledWith(
    expect.stringContaining('UPDATE source_finder_images'),
    [12, photo.url],
  );
  expect(
    execute.mock.calls.some(([statement]) =>
      statement.includes('INSERT INTO source_finder_searches'),
    ),
  ).toBe(false);
});

test('un segundo error deja intacto el historial', async () => {
  jest.mocked(searchImage).mockRejectedValueOnce(new Error('Límite alcanzado'));
  await expect(useSourceFinderStore.getState().retryImage(12, photo.url)).rejects.toThrow(
    'Límite',
  );
  expect(execute).not.toHaveBeenCalled();
});

test('si falla el guardado, no confirma el cambio de clave de SauceNAO', async () => {
  execute.mockRejectedValueOnce(new Error('sin espacio'));
  await expect(useSourceFinderStore.getState().saveApiKey('otra')).rejects.toThrow();
  expect(useSourceFinderStore.getState().apiKey).toBe('sample');
});
