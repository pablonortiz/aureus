import {getDatabase} from '../../../core/database';
import {vaultService} from './vaultService';

function canonicalPath(path: string) {
  return path.replace(/^\/data\/data\//, '/data/user/0/');
}

export async function checkLibrary() {
  const database = getDatabase();
  const check = await database.execute('PRAGMA quick_check(1)');
  const references = await database.execute('PRAGMA foreign_key_check');
  const databaseOk = check.rows[0]?.quick_check === 'ok' && references.rows.length === 0;
  const {rows} = await database.execute(
    'SELECT vault_path, file_size, trashed_at FROM gallery_media',
  );
  const files = await vaultService.listFiles();
  const sizes = new Map(files.map(file => [canonicalPath(file.path), Number(file.size)]));
  let trashed = 0,
    missing = 0,
    changed = 0,
    unchecked = 0;
  for (const row of rows) {
    if (row.trashed_at != null) trashed++;
    const path = canonicalPath(String(row.vault_path));
    const size = sizes.get(path);
    const expected = Number(row.file_size);
    if (size === undefined) missing++;
    else if (!size || (expected > 0 && size !== expected)) changed++;
    else if (!expected) unchecked++;
    sizes.delete(path);
  }
  return {
    total: rows.length,
    trashed,
    missing,
    changed,
    unchecked,
    unlinked: sizes.size,
    databaseOk,
  };
}
