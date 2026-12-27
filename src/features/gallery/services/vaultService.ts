import {
  DocumentDirectoryPath,
  exists as fsExists,
  mkdir,
  writeFile,
  copyFile,
  stat as fsStat,
  unlink,
  readDir,
} from '@dr.pogodin/react-native-fs';
import {NativeModules, PermissionsAndroid, Platform} from 'react-native';
import {createThumbnail} from 'react-native-create-thumbnail';

const {GalleryPicker, VaultImport} = NativeModules;

const VAULT_DIR = `${DocumentDirectoryPath}/vault`;
const THUMBNAILS_DIR = `${VAULT_DIR}/.thumbnails`;
let lastThumbnail = Promise.resolve<string | null>(null);

export interface PickedFile {
  filename: string;
  vaultPath: string;
  originalName: string;
  mediaType: 'image' | 'video';
  fileSize: number;
  contentUri: string | null;
}

function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, token => {
    const digit = Math.floor(Math.random() * 16);
    return (token === 'x' ? digit : 8 + (digit % 4)).toString(16);
  });
}

export const vaultService = {
  async initVault(): Promise<void> {
    const dirExists = await fsExists(VAULT_DIR);
    if (!dirExists) {
      await mkdir(VAULT_DIR);
    }
    const thumbExists = await fsExists(THUMBNAILS_DIR);
    if (!thumbExists) {
      await mkdir(THUMBNAILS_DIR);
    }
    const nomediaPath = `${VAULT_DIR}/.nomedia`;
    const nomediaExists = await fsExists(nomediaPath);
    if (!nomediaExists) {
      await writeFile(nomediaPath, '', 'utf8');
    }
  },

  async pickAndImport(): Promise<(PickedFile | null)[]> {
    await this.initVault();
    return GalleryPicker.pickAndImport(VAULT_DIR);
  },

  async removeOriginals(uris: string[]): Promise<boolean> {
    return VaultImport.removeOriginals(uris);
  },

  async importFromCamera(
    sourceUri: string,
    mediaType: 'image' | 'video',
  ): Promise<{filename: string; vaultPath: string; fileSize: number}> {
    await this.initVault();

    const filename = `${uuid()}.vault`;
    const vaultPath = `${VAULT_DIR}/${filename}`;

    let normalizedUri = sourceUri;
    if (normalizedUri.startsWith('file://')) {
      normalizedUri = normalizedUri.replace('file://', '');
    }

    const source = await fsStat(normalizedUri);
    await copyFile(normalizedUri, vaultPath);
    const fileSize = Number((await fsStat(vaultPath)).size);
    if (!fileSize || fileSize !== Number(source.size)) {
      throw new Error('No se pudo verificar la copia de la cámara.');
    }
    if (mediaType === 'video') {
      await this.generateThumbnail(filename);
    }
    return {filename, vaultPath, fileSize};
  },

  async deleteFile(vaultPath: string): Promise<void> {
    const fileExists = await fsExists(vaultPath);
    if (fileExists) {
      await unlink(vaultPath);
    }
    const filename = vaultPath.split('/').pop() || '';
    const thumbPath = `${THUMBNAILS_DIR}/${filename}.jpg`;
    const thumbExists = await fsExists(thumbPath);
    if (thumbExists) {
      await unlink(thumbPath);
    }
  },

  async exportFile(vaultPath: string, originalName: string): Promise<string> {
    if (Platform.OS === 'android' && Number(Platform.Version) < 29) {
      const permission = PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE;
      if (
        !(await PermissionsAndroid.check(permission)) &&
        (await PermissionsAndroid.request(permission)) !== PermissionsAndroid.RESULTS.GRANTED
      ) {
        throw new Error('Sin permiso de escritura');
      }
    }
    const exportedName = await VaultImport.exportToDownloads(vaultPath, originalName);
    return exportedName;
  },

  getFileUri(vaultPath: string): string {
    return `file://${vaultPath}`;
  },

  getThumbnailUri(filename: string): string {
    return `file://${THUMBNAILS_DIR}/${filename}.jpg`;
  },

  async generateThumbnail(filename: string, signal?: AbortSignal): Promise<string | null> {
    if (Platform.OS === 'android') {
      // Wait before crossing the bridge so scrolled-away cells can cancel their decode.
      lastThumbnail = lastThumbnail
        .then(() => (signal?.aborted ? null : VaultImport.generateThumbnail(filename)))
        .catch(() => null);
      return lastThumbnail;
    }
    try {
      await this.initVault();
      const vaultPath = `${VAULT_DIR}/${filename}`;
      const result = await createThumbnail({
        url: `file://${vaultPath}`,
        timeStamp: 1000,
        format: 'jpeg',
      });
      const thumbPath = `${THUMBNAILS_DIR}/${filename}.jpg`;
      let thumbSource = result.path;
      if (thumbSource.startsWith('file://')) {
        thumbSource = thumbSource.replace('file://', '');
      }
      await copyFile(thumbSource, thumbPath);
      return thumbPath;
    } catch {
      return null;
    }
  },

  async cleanupFiles(vaultPaths: string[]): Promise<void> {
    for (const path of vaultPaths) {
      await this.deleteFile(path);
    }
  },

  async listFiles() {
    if (!(await fsExists(VAULT_DIR))) return [];
    const entries = await readDir(VAULT_DIR);
    return entries.filter(entry => entry.isFile() && entry.name.endsWith('.vault'));
  },
};
