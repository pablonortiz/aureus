import {create} from 'zustand';
import {getDatabase} from '../../../core/database';
import {importFiles} from '../services/importFiles';
import {vaultService} from '../services/vaultService';
import type {GalleryFolder, GalleryMedia, GalleryCategory} from '../../../core/types';
import type {Asset} from 'react-native-image-picker';

import {searchText} from '../../../core/utils/searchText';
import {assignCategories, readMedia, readTrash, updateMedia} from '../services/library';

let session = 0;
let latestMedia = 0;

interface GalleryState {
  // Auth
  isUnlocked: boolean;

  // Data
  folders: GalleryFolder[];
  media: GalleryMedia[];
  categories: GalleryCategory[];
  trashedMedia: GalleryMedia[];

  // UI state
  selectedIds: number[];
  selectionMode: boolean;
  currentFolderId: number | null;
  filterCategoryId: number | null;
  showFavoritesOnly: boolean;
  searchQuery: string;
  sortBy: 'date' | 'size';
  loading: boolean;
  importing: boolean;
  importToast: {visible: boolean; message: string} | null;

  // Actions - Auth
  lock: () => void;

  // Actions - Folders
  loadFolders: (parentId?: number | null) => Promise<void>;
  createFolder: (name: string, parentId?: number | null) => Promise<number>;
  renameFolder: (id: number, name: string) => Promise<void>;
  deleteFolder: (id: number) => Promise<void>;

  // Actions - Media
  loadMedia: (folderId?: number | null) => Promise<void>;
  importFromPicker: () => Promise<boolean>;
  importFromCamera: (assets: Asset[]) => Promise<void>;
  moveMedia: (mediaIds: number[], folderId: number | null) => Promise<void>;
  favoriteMedia: (ids: number[], favorite: boolean) => Promise<void>;
  toggleFavorite: (id: number) => Promise<void>;
  updateNotes: (id: number, notes: string) => Promise<void>;
  trashMedia: (ids: number[]) => Promise<void>;
  restoreMedia: (ids: number[]) => Promise<void>;
  permanentDelete: (ids: number[]) => Promise<void>;
  exportMedia: (ids: number[]) => Promise<string[]>;

  // Actions - Categories
  loadCategories: () => Promise<void>;
  createCategory: (name: string, color: string, icon: string) => Promise<void>;
  deleteCategory: (id: number) => Promise<void>;
  assignCategories: (mediaId: number, categoryIds: number[]) => Promise<void>;

  // Actions - Selection
  toggleSelection: (id: number) => void;
  selectAll: () => void;
  clearSelection: () => void;

  // Actions - Trash
  loadTrash: () => Promise<void>;
}

export const useGalleryStore = create<GalleryState>((set, get) => ({
  isUnlocked: false,
  folders: [],
  media: [],
  categories: [],
  trashedMedia: [],
  selectedIds: [],
  selectionMode: false,
  currentFolderId: null,
  filterCategoryId: null,
  showFavoritesOnly: false,
  searchQuery: '',
  sortBy: 'date',
  loading: false,
  importing: false,
  importToast: null,

  lock: () => {
    session++;
    set({
      loading: false,
      importToast: null,
      isUnlocked: false,
      selectedIds: [],
      selectionMode: false,
      media: [],
      folders: [],
      categories: [],
      trashedMedia: [],
      searchQuery: '',
      filterCategoryId: null,
      showFavoritesOnly: false,
      currentFolderId: null,
    });
  },

  loadFolders: async parentId => {
    const requestSession = session;
    if (!get().isUnlocked) return;
    const db = getDatabase();
    const result = await db.execute(
      `SELECT gf.*, COUNT(gm.id) as media_count FROM gallery_folders gf
       LEFT JOIN gallery_media gm ON gm.folder_id=gf.id AND gm.trashed_at IS NULL
       WHERE gf.parent_id IS ? GROUP BY gf.id ORDER BY gf.name`,
      [parentId ?? null],
    );
    if (requestSession !== session) return;
    const folders: GalleryFolder[] = [];
    for (const row of result.rows) {
      folders.push({
        id: row.id as number,
        name: row.name as string,
        parent_id: (row.parent_id as number) || null,
        cover_media_id: (row.cover_media_id as number) || null,
        created_at: row.created_at as string,
        media_count: (row.media_count as number) || 0,
      });
    }
    set({folders});
  },

  createFolder: async (name, parentId) => {
    const db = getDatabase();
    const result = await db.execute(
      'INSERT INTO gallery_folders (name, parent_id) VALUES (?, ?)',
      [name, parentId ?? null],
    );
    await get().loadFolders(parentId);
    return result.insertId as number;
  },

  renameFolder: async (id, name) => {
    const db = getDatabase();
    await db.execute('UPDATE gallery_folders SET name = ? WHERE id = ?', [name, id]);
    await get().loadFolders();
  },

  deleteFolder: async id => {
    const db = getDatabase();
    await db.transaction(async transaction => {
      await transaction.execute('UPDATE gallery_media SET folder_id=NULL WHERE folder_id=?', [
        id,
      ]);
      await transaction.execute(
        'UPDATE gallery_folders SET parent_id=NULL WHERE parent_id=?',
        [id],
      );
      await transaction.execute('DELETE FROM gallery_folders WHERE id=?', [id]);
    });
    if (get().currentFolderId === id) set({currentFolderId: null});
    await get().loadFolders();
    await get().loadMedia(get().currentFolderId);
  },

  loadMedia: async (folderId = get().currentFolderId) => {
    if (!get().isUnlocked) return;
    const requestSession = session;
    const request = ++latestMedia;
    const {filterCategoryId, showFavoritesOnly, searchQuery, sortBy, currentFolderId} = get();
    set({
      currentFolderId: folderId,
      loading: true,
      ...(folderId !== currentFolderId ? {media: []} : {}),
    });
    try {
      const media = await readMedia({
        folderId,
        filterCategoryId,
        showFavoritesOnly,
        searchQuery,
        sortBy,
      });
      if (requestSession === session && request === latestMedia) set({media});
    } finally {
      if (request === latestMedia) set({loading: false});
    }
  },

  importFromPicker: async () => {
    const {currentFolderId} = get();
    set({importToast: {visible: true, message: 'Importando...'}});
    try {
      const files = await vaultService.pickAndImport();
      if (!files.length) {
        return true;
      }
      return await importFiles(files, currentFolderId);
    } finally {
      set({importToast: null});
      if (get().isUnlocked) {
        await get().loadMedia();
      }
    }
  },

  importFromCamera: async assets => {
    const db = getDatabase();
    const {currentFolderId} = get();
    const validAssets = assets.filter(a => a.uri);

    if (validAssets.length === 0) return;

    set({
      importToast: {visible: true, message: `Importando ${validAssets.length} archivo(s)...`},
    });

    for (const asset of validAssets) {
      const mediaType: 'image' | 'video' = asset.type?.startsWith('video')
        ? 'video'
        : 'image';
      const originalName =
        asset.fileName || `media_${Date.now()}.${mediaType === 'video' ? 'mp4' : 'jpg'}`;

      const {filename, vaultPath, fileSize} = await vaultService.importFromCamera(
        asset.uri!,
        mediaType,
      );

      await db.execute(
        `INSERT INTO gallery_media
         (filename, original_name, vault_path, media_type, file_size, width, height, duration, folder_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          filename,
          originalName,
          vaultPath,
          mediaType,
          fileSize,
          asset.width || null,
          asset.height || null,
          asset.duration ? Math.round(asset.duration) : null,
          currentFolderId,
        ],
      );
    }

    await get().loadMedia();
    set({
      importToast: {visible: true, message: `${validAssets.length} archivo(s) importado(s)`},
    });
    setTimeout(() => set({importToast: null}), 2000);
  },

  moveMedia: async (mediaIds, folderId) => {
    await updateMedia(mediaIds, 'folder_id=?', [folderId]);
    get().clearSelection();
    await get().loadMedia();
    await get().loadFolders();
  },

  favoriteMedia: async (ids, favorite) => {
    await updateMedia(ids, 'is_favorite=?', [Number(favorite)]);
    get().clearSelection();
    await get().loadMedia();
  },

  toggleFavorite: async id => {
    const db = getDatabase();
    await db.execute(
      'UPDATE gallery_media SET is_favorite = CASE WHEN is_favorite = 1 THEN 0 ELSE 1 END WHERE id = ?',
      [id],
    );
    await get().loadMedia();
  },

  updateNotes: async (id, notes) => {
    const db = getDatabase();
    const normalized = notes ? searchText(notes) : null;
    await db.execute(
      'UPDATE gallery_media SET notes = ?, notes_normalized = ? WHERE id = ?',
      [notes, normalized, id],
    );
    await get().loadMedia();
  },

  trashMedia: async ids => {
    await updateMedia(ids, "trashed_at=datetime('now')");
    get().clearSelection();
    await get().loadMedia();
    await get().loadFolders();
  },

  restoreMedia: async ids => {
    await updateMedia(ids, 'trashed_at=NULL');
    await get().loadTrash();
    await get().loadFolders();
  },

  permanentDelete: async ids => {
    const db = getDatabase();
    const placeholders = ids.map(() => '?').join(',');
    // Get vault paths to delete files
    const result = await db.execute(
      `SELECT vault_path FROM gallery_media WHERE trashed_at IS NOT NULL AND id IN (${placeholders})`,
      ids,
    );
    const paths = result.rows.map(r => r.vault_path as string);
    await vaultService.cleanupFiles(paths);
    await db.execute(
      `DELETE FROM gallery_media WHERE trashed_at IS NOT NULL AND id IN (${placeholders})`,
      ids,
    );
    await get().loadTrash();
  },

  exportMedia: async ids => {
    const db = getDatabase();
    const placeholders = ids.map(() => '?').join(',');
    const result = await db.execute(
      `SELECT vault_path, original_name FROM gallery_media WHERE id IN (${placeholders})`,
      ids,
    );
    const exportedPaths: string[] = [];
    for (const row of result.rows) {
      const path = await vaultService.exportFile(
        row.vault_path as string,
        row.original_name as string,
      );
      exportedPaths.push(path);
    }
    set({selectedIds: [], selectionMode: false});
    return exportedPaths;
  },

  loadCategories: async () => {
    if (!get().isUnlocked) return;
    const requestSession = session;
    const result = await getDatabase().execute(
      'SELECT * FROM gallery_categories ORDER BY name',
    );
    if (requestSession !== session) return;
    const categories: GalleryCategory[] = [];
    for (const row of result.rows) {
      categories.push({
        id: row.id as number,
        name: row.name as string,
        color: (row.color as string) || null,
        icon: (row.icon as string) || null,
        created_at: row.created_at as string,
      });
    }
    set({categories});
  },

  createCategory: async (name, color, icon) => {
    const db = getDatabase();
    await db.execute(
      'INSERT OR IGNORE INTO gallery_categories (name, color, icon) VALUES (?, ?, ?)',
      [name, color, icon],
    );
    await get().loadCategories();
  },

  deleteCategory: async id => {
    const db = getDatabase();
    await db.execute('DELETE FROM gallery_categories WHERE id = ?', [id]);
    if (get().filterCategoryId === id) set({filterCategoryId: null});
    await get().loadCategories();
  },

  assignCategories: async (mediaId, categoryIds) => {
    await assignCategories(mediaId, categoryIds);
    await get().loadMedia();
  },

  toggleSelection: id => {
    const {selectedIds} = get();
    const newIds = selectedIds.includes(id)
      ? selectedIds.filter(i => i !== id)
      : [...selectedIds, id];
    set({selectedIds: newIds, selectionMode: newIds.length > 0});
  },

  selectAll: () => {
    const {media} = get();
    set({selectedIds: media.map(m => m.id), selectionMode: true});
  },

  clearSelection: () => {
    set({selectedIds: [], selectionMode: false});
  },

  loadTrash: async () => {
    if (!get().isUnlocked) return;
    const requestSession = session;
    const trashedMedia = await readTrash();
    if (requestSession === session) set({trashedMedia});
  },
}));
