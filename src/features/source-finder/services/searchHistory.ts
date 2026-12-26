import {getDatabase} from '../../../core/database';
import type {Transaction} from '@op-engineering/op-sqlite';
import type {PhotoSearch} from './searchPhotos';
import type {TweetData} from './fxTwitterService';

async function saveMatches(transaction: Transaction, searchId: number, photo: PhotoSearch) {
  for (const result of photo.results) {
    await transaction.execute(
      `INSERT INTO source_finder_results
       (search_id, image_url, source_name, source_title, similarity, source_url, thumbnail_url, index_name, creators)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        searchId,
        photo.url,
        result.sourceName,
        result.sourceTitle,
        result.similarity,
        result.sourceUrl,
        result.thumbnailUrl,
        result.indexName,
        result.creators,
      ],
    );
  }
}

export async function saveSearch(url: string, tweet: TweetData, photos: PhotoSearch[]) {
  let searchId: number | undefined;
  await getDatabase().transaction(async transaction => {
    const result = await transaction.execute(
      `INSERT INTO source_finder_searches
        (tweet_url, tweet_id, tweet_text, tweet_author, tweet_author_avatar, image_count)
        VALUES (?, ?, ?, ?, ?, ?)`,
      [url, tweet.tweetId, tweet.text, tweet.authorName, tweet.authorAvatar, photos.length],
    );
    if (!result.insertId) {
      throw new Error('No se pudo guardar la búsqueda.');
    }
    searchId = result.insertId;
    for (const photo of photos) {
      await transaction.execute(
        'INSERT INTO source_finder_images (search_id, image_url, failed) VALUES (?, ?, ?)',
        [searchId, photo.url, Number(photo.failed)],
      );
      await saveMatches(transaction, searchId, photo);
    }
  });
  return searchId!;
}

export async function completeImage(searchId: number, photo: PhotoSearch) {
  await getDatabase().transaction(async transaction => {
    const updated = await transaction.execute(
      'UPDATE source_finder_images SET failed=0 WHERE search_id=? AND image_url=? AND failed=1',
      [searchId, photo.url],
    );
    if (updated.rowsAffected) await saveMatches(transaction, searchId, photo);
  });
}
