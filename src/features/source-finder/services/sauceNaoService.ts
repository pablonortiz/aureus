export interface SauceNaoResult {
  similarity: number;
  sourceName: string | null;
  sourceTitle: string | null;
  sourceUrl: string | null;
  thumbnailUrl: string | null;
  indexName: string | null;
  creators: string | null;
}

const SAUCENAO_API = 'https://saucenao.com/search.php';

export async function searchImage(
  imageUrl: string,
  apiKey: string,
): Promise<SauceNaoResult[]> {
  if (!apiKey) {
    throw new Error('API key de SauceNAO no configurada.');
  }

  const params = new URLSearchParams({
    api_key: apiKey,
    url: imageUrl,
    output_type: '2',
    db: '999',
    numres: '5',
  });

  const response = await fetch(`${SAUCENAO_API}?${params.toString()}`);

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error('Límite de SauceNAO alcanzado. Probá más tarde.');
    }
    if (response.status === 403) {
      throw new Error('API key de SauceNAO inválida o límite alcanzado.');
    }
    throw new Error('Error al buscar en SauceNAO.');
  }

  const data = await response.json();

  if (Number(data?.header?.status) < 0 || !Array.isArray(data?.results)) {
    throw new Error('SauceNAO no pudo procesar la imagen. Revisá la clave y el límite de consultas.');
  }

  const results: SauceNaoResult[] = [];

  for (const match of data.results) {
    const similarity = parseFloat(match.header?.similarity || '0');
    if (!Number.isFinite(similarity) || similarity < 50) {
      continue;
    }

    const extUrls = match.data?.ext_urls || [];
    const sourceUrl = extUrls[0] || null;

    const rawCreator = match.data?.creator;
    const creators =
      match.data?.member_name ||
      match.data?.author_name ||
      (Array.isArray(rawCreator) ? rawCreator.join(', ') : rawCreator) ||
      null;

    results.push({
      similarity,
      sourceName: match.data?.source || null,
      sourceTitle: match.data?.title || null,
      sourceUrl,
      thumbnailUrl: match.header?.thumbnail || null,
      indexName: match.header?.index_name || null,
      creators: creators || null,
    });
  }

  return results
    .sort((first, second) => second.similarity - first.similarity)
    .slice(0, 3);
}
