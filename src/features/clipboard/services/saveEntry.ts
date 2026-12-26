import {getDatabase} from '../../../core/database';

export interface EntryInput {
  title: string;
  type: 'link' | 'note';
  url?: string;
  content?: string;
  folderId?: number | null;
  tagIds?: number[];
}

export function saveEntry(entry: EntryInput, isPrivate: boolean, entryId?: number) {
  const {title, type, url, content, folderId, tagIds = []} = entry;
  const values = [
    title,
    type === 'link' ? url || '' : '',
    type,
    type === 'note' ? content || '' : null,
    folderId ?? null,
  ];
  return getDatabase().transaction(async transaction => {
    let linkId = entryId;
    if (linkId) {
      const updated = await transaction.execute(
        `UPDATE clipboard_links SET title=?, url=?, type=?, content=?, folder_id=?, updated_at=datetime('now')
         WHERE id=? AND is_private=?`,
        [...values, linkId, Number(isPrivate)],
      );
      if (!updated.rowsAffected) throw new Error('El registro ya no está disponible.');
      await transaction.execute('DELETE FROM clipboard_link_tags WHERE link_id=?', [linkId]);
    } else {
      const result = await transaction.execute(
        'INSERT INTO clipboard_links (title, url, type, content, folder_id, is_private) VALUES (?, ?, ?, ?, ?, ?)',
        [...values, Number(isPrivate)],
      );
      linkId = result.insertId;
    }
    if (!linkId) throw new Error('No se pudo guardar.');
    for (const tagId of tagIds) {
      await transaction.execute(
        'INSERT OR IGNORE INTO clipboard_link_tags (link_id, tag_id) VALUES (?, ?)',
        [linkId, tagId],
      );
    }
  });
}
