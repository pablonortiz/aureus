import {create} from 'zustand';
import {getDatabase} from '../../../core/database';
import type {SourceSearch, SourceResult} from '../../../core/types';
import {fetchTweet} from '../services/fxTwitterService';
import {searchPhotos} from '../services/searchPhotos';
import {saveSearch, completeImage} from '../services/searchHistory';
import {searchImage} from '../services/sauceNaoService';

interface SourceFinderState {
  searches: SourceSearch[];
  currentResults: SourceResult[];
  currentImages: {url: string; failed: boolean}[];
  loadError: boolean;
  loading: boolean;
  searching: boolean;
  searchProgress: string;
  apiKey: string;

  loadSearches: () => Promise<void>;
  loadApiKey: () => Promise<void>;
  saveApiKey: (key: string) => Promise<void>;
  retryImage: (searchId: number, url: string) => Promise<void>;
  searchTweet: (url: string) => Promise<number>;
  loadResults: (searchId: number) => Promise<void>;
  deleteSearch: (id: number) => Promise<void>;
}

let latestResults = 0;
let activeSearch: number | undefined;

export const useSourceFinderStore = create<SourceFinderState>((set, get) => ({
  searches: [],
  currentResults: [],
  currentImages: [],
  loadError: false,
  loading: false,
  searching: false,
  searchProgress: '',
  apiKey: '',

  loadApiKey: async () => {
    try {
      const db = getDatabase();
      const result = await db.execute(
        "SELECT value FROM app_settings WHERE key = 'saucenao_api_key'",
      );
      if (result.rows.length > 0) {
        set({apiKey: result.rows[0].value as string});
      }
    } catch {
      // Silently fail
    }
  },

  saveApiKey: async key => {
    await getDatabase().execute(
      "INSERT OR REPLACE INTO app_settings (key, value) VALUES ('saucenao_api_key', ?)",
      [key],
    );
    set({apiKey: key});
  },

  retryImage: async (searchId, url) => {
    const results = await searchImage(url, get().apiKey);
    await completeImage(searchId, {url, results, failed: false});
    if (activeSearch === searchId) await get().loadResults(searchId);
  },

  loadSearches: async () => {
    set({loading: true});
    try {
      const db = getDatabase();
      const result = await db.execute(
        'SELECT * FROM source_finder_searches ORDER BY created_at DESC',
      );
      const searches: SourceSearch[] = result.rows.map(row => ({
        id: row.id as number,
        tweet_url: row.tweet_url as string,
        tweet_id: row.tweet_id as string,
        tweet_text: row.tweet_text as string | null,
        tweet_author: row.tweet_author as string | null,
        tweet_author_avatar: row.tweet_author_avatar as string | null,
        image_count: row.image_count as number,
        created_at: row.created_at as string,
      }));
      set({searches, loading: false});
    } catch {
      set({loading: false});
    }
  },

  searchTweet: async (url: string) => {
    const {apiKey} = get();
    if (!apiKey) {
      throw new Error('Configurá tu API key de SauceNAO primero (tocá el ícono ⚙️).');
    }

    set({searching: true, searchProgress: 'Obteniendo tweet...'});

    try {
      const tweetData = await fetchTweet(url);
      const photos = await searchPhotos(tweetData.photos, apiKey, searchProgress =>
        set({searchProgress}),
      );
      const searchId = await saveSearch(url, tweetData, photos);
      await get().loadSearches();
      return searchId;
    } finally {
      set({searching: false, searchProgress: ''});
    }
  },

  loadResults: async (searchId: number) => {
    activeSearch = searchId;
    const request = ++latestResults;
    try {
      const db = getDatabase();
      const result = await db.execute(
        'SELECT * FROM source_finder_results WHERE search_id = ? ORDER BY similarity DESC',
        [searchId],
      );
      const results: SourceResult[] = result.rows.map(row => ({
        id: row.id as number,
        search_id: row.search_id as number,
        image_url: row.image_url as string,
        source_name: row.source_name as string | null,
        source_title: row.source_title as string | null,
        similarity: row.similarity as number,
        source_url: row.source_url as string | null,
        thumbnail_url: row.thumbnail_url as string | null,
        index_name: row.index_name as string | null,
        creators: row.creators as string | null,
        created_at: row.created_at as string,
      }));
      const images = await db.execute(
        'SELECT image_url, failed FROM source_finder_images WHERE search_id = ? ORDER BY id',
        [searchId],
      );
      const currentImages = images.rows.map(row => ({
        url: row.image_url as string,
        failed: !!row.failed,
      }));
      if (request === latestResults)
        set({currentResults: results, currentImages, loadError: false});
    } catch {
      if (request === latestResults)
        set({currentResults: [], currentImages: [], loadError: true});
    }
  },

  deleteSearch: async (id: number) => {
    try {
      const db = getDatabase();
      await db.execute('DELETE FROM source_finder_searches WHERE id = ?', [id]);
      await get().loadSearches();
    } catch {
      // Silently fail
    }
  },
}));
