import {getDatabase} from '../../../core/database';
import {vaultService, type PickedFile} from './vaultService';

async function registerFiles(files: PickedFile[], folderId: number | null) {
  await getDatabase().transaction(async transaction => {
    for (const file of files) {
      const result = await transaction.execute(
        `INSERT INTO gallery_media
          (filename, original_name, vault_path, media_type, file_size, folder_id)
          VALUES (?, ?, ?, ?, ?, ?)`,
        [
          file.filename,
          file.originalName,
          file.vaultPath,
          file.mediaType,
          file.fileSize,
          folderId,
        ],
      );
      if (!result.insertId) {
        throw new Error('No se guardó el registro del archivo.');
      }
    }
  });
}

/** Only offer removal when every selected file was verified and committed. */
export async function importFiles(copies: (PickedFile | null)[], folderId: number | null) {
  const files = copies.filter((file): file is PickedFile => !!file && file.fileSize > 0);
  if (!files.length) {
    throw new Error('No se pudo verificar la copia. Se conservaron los originales.');
  }
  await registerFiles(files, folderId);
  const uris: string[] = [];
  for (const file of files) {
    if (file.mediaType === 'video') {
      await vaultService.generateThumbnail(file.filename);
    }
    if (file.contentUri) {
      uris.push(file.contentUri);
    }
  }
  if (files.length !== copies.length) {
    throw new Error(
      `Se guardaron ${files.length} de ${copies.length}. Se conservaron todos los originales.`,
    );
  }
  return uris.length === copies.length && vaultService.removeOriginals(uris);
}
