import type {TweetPhoto} from './fxTwitterService';
import {searchImage, type SauceNaoResult} from './sauceNaoService';

export interface PhotoSearch {
  url: string;
  results: SauceNaoResult[];
  failed: boolean;
}

export async function searchPhotos(
  photos: TweetPhoto[],
  apiKey: string,
  onProgress: (message: string) => void,
) {
  const searches: PhotoSearch[] = [];
  let failure: unknown;
  for (const photo of photos) {
    if (searches.length) {
      await new Promise<void>(resolve => setTimeout(resolve, 5000));
    }
    onProgress(`Analizando imagen ${searches.length + 1} de ${photos.length}…`);
    const {url} = photo;
    try {
      const results = await searchImage(url, apiKey);
      searches.push({url, results, failed: false});
    } catch (error) {
      failure = error;
      searches.push({url, results: [], failed: true});
    }
  }
  if (searches.every(search => search.failed)) {
    throw failure;
  }
  return searches;
}
