import type {ClipboardLink} from '../../../core/types';
import {searchText} from '../../../core/utils/searchText';

export function entryText(entry: ClipboardLink) {
  return entry.type === 'note' ? entry.content || entry.notes || '' : entry.url;
}

export function matchesEntry(entry: ClipboardLink, term: string) {
  if (!term) return true;
  const query = searchText(term);
  return (
    [entry.title, entryText(entry), entry.folder_name, entry.notes].some(
      value => value && searchText(value).includes(query),
    ) || !!entry.tags?.some(tag => searchText(tag.name).includes(query))
  );
}
