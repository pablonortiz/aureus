import {searchImage} from '../sauceNaoService';

afterEach(() => jest.restoreAllMocks());

const search = () => searchImage('https://example.org/photo.jpg', 'test');

function respond(status: number, data: unknown) {
  jest.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok: status === 200,
    status,
    json: async () => data,
  } as Response);
}

test('a rejected API request with HTTP 200 is not a miss', async () => {
  respond(200, {header: {status: -1}, results: []});
  await expect(search()).rejects.toThrow('SauceNAO');
});

test('quota errors and malformed responses are visible', async () => {
  respond(429, null);
  await expect(search()).rejects.toThrow('Límite');
  respond(200, {});
  await expect(search()).rejects.toThrow('SauceNAO');
});

test('valid matches are sorted and keep source metadata', async () => {
  respond(200, {
    header: {status: 0},
    results: ['51.2', '42.6', '85.2', 'NaN'].map(similarity => ({
      header: {similarity, index_name: 'Art'},
      data: {
        title: 'Example',
        creator: ['Alpha', 'Beta'],
        ext_urls: ['https://example.org'],
      },
    })),
  });
  const matches = await search();
  expect(matches.map(match => match.similarity)).toEqual([85.2, 51.2]);
  expect(matches[0]).toMatchObject({
    creators: 'Alpha, Beta',
    sourceUrl: 'https://example.org',
  });
});
