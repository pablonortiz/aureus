import type {QueryResult} from '@op-engineering/op-sqlite';
import {getDatabase} from '../../../core/database';
import type {GalleryCategory, GalleryMedia} from '../../../core/types';
import {searchText} from '../../../core/utils/searchText';

interface MediaFilters {
  folderId: number | null;
  filterCategoryId: number | null;
  showFavoritesOnly: boolean;
  searchQuery: string;
  sortBy: 'date' | 'size';
}

type MediaRow = QueryResult['rows'][number];

function mediaFromRow(row: MediaRow): GalleryMedia {
  return {
    id: row.id as number,
    filename: row.filename as string,
    original_name: row.original_name as string,
    vault_path: row.vault_path as string,
    media_type: row.media_type as 'image' | 'video',
    file_size: (row.file_size as number) || 0,
    width: row.width as number | null,
    height: row.height as number | null,
    duration: row.duration as number | null,
    folder_id: row.folder_id as number | null,
    is_favorite: !!row.is_favorite,
    notes: row.notes as string | null,
    trashed_at: row.trashed_at as string | null,
    created_at: row.created_at as string,
    categories: [],
  };
}

function categoryFromRow(row: MediaRow): GalleryCategory {
  return {
    id: row.category_id as number,
    name: row.category_name as string,
    color: row.color as string | null,
    icon: row.icon as string | null,
    created_at: row.category_created as string,
  };
}

function groupMedia(rows: MediaRow[], query: string) {
  const files: GalleryMedia[] = [];
  let current: GalleryMedia | undefined;
  let included = false;
  for (const row of rows) {
    if (!current || current.id !== row.id) {
      current = mediaFromRow(row);
      included =
        !query ||
        [current.original_name, current.notes, row.folder_name as string | null].some(
          text => text && searchText(text).includes(query),
        );
      if (included) files.push(current);
    }
    if (!row.category_id) continue;
    const category = categoryFromRow(row);
    current.categories?.push(category);
    if (!included && searchText(category.name).includes(query)) {
      files.push(current);
      included = true;
    }
  }
  return files;
}

export async function readMedia(filters: MediaFilters) {
  const conditions = ['media.trashed_at IS NULL'];
  const parameters: number[] = [];
  if (filters.folderId !== null) {
    conditions.push('media.folder_id=?');
    parameters.push(filters.folderId);
  }
  if (filters.showFavoritesOnly) conditions.push('media.is_favorite=1');
  if (filters.filterCategoryId !== null) {
    conditions.push(
      'media.id IN (SELECT media_id FROM gallery_media_categories WHERE category_id=?)',
    );
    parameters.push(filters.filterCategoryId);
  }
  const order = filters.sortBy === 'size' ? 'media.file_size' : 'media.created_at';
  const result = await getDatabase().execute(
    `
    SELECT media.*, folder.name AS folder_name, category.id AS category_id,
      category.name AS category_name, category.color, category.icon, category.created_at AS category_created
    FROM gallery_media media
    LEFT JOIN gallery_folders folder ON folder.id=media.folder_id
    LEFT JOIN gallery_media_categories membership ON membership.media_id=media.id
    LEFT JOIN gallery_categories category ON category.id=membership.category_id
    WHERE ${conditions.join(' AND ')}
    ORDER BY ${order} DESC, media.id DESC, category.name`,
    parameters,
  );
  return groupMedia(result.rows, searchText(filters.searchQuery));
}

export async function readTrash() {
  const result = await getDatabase().execute(
    'SELECT * FROM gallery_media WHERE trashed_at IS NOT NULL ORDER BY trashed_at DESC, id DESC',
  );
  return result.rows.map(mediaFromRow);
}

export function updateMedia(
  ids: number[],
  assignment: string,
  values: (number | null)[] = [],
) {
  return getDatabase().transaction(async transaction => {
    for (let start = 0; start < ids.length; start += 500) {
      const batch = ids.slice(start, start + 500);
      const placeholders = batch.map(() => '?').join(',');
      await transaction.execute(
        `UPDATE gallery_media SET ${assignment} WHERE id IN (${placeholders})`,
        [...values, ...batch],
      );
    }
  });
}

export function assignCategories(mediaId: number, categoryIds: number[]) {
  return getDatabase().transaction(async transaction => {
    await transaction.execute('DELETE FROM gallery_media_categories WHERE media_id=?', [
      mediaId,
    ]);
    for (const categoryId of categoryIds) {
      await transaction.execute(
        'INSERT OR IGNORE INTO gallery_media_categories (media_id,category_id) VALUES (?,?)',
        [mediaId, categoryId],
      );
    }
  });
}
