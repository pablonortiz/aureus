import type {GalleryMedia} from '../../../core/types';

interface RowLayout {
  key: string;
  offset: number;
  length: number;
}
interface Heading extends RowLayout {
  type: 'heading';
  label: string;
  count: number;
}
interface Photos extends RowLayout {
  type: 'photos';
  start: number;
  files: GalleryMedia[];
}
export type MediaRow = Heading | Photos;
const months = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

function dayLabel(created: string, today: string, yesterday: string) {
  const date = new Date(
    /^\d{4}-\d\d-\d\d /.test(created) ? created.replace(' ', 'T') + 'Z' : created,
  );
  const local = date.toDateString();
  if (local === today) return 'Hoy';
  if (local === yesterday) return 'Ayer';
  return Number.isNaN(date.getTime())
    ? 'Sin fecha'
    : `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export function makeRows(
  media: GalleryMedia[],
  stride: number,
  groupDates: boolean,
  now = new Date(),
) {
  const today = now.toDateString();
  const yesterday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 1,
  ).toDateString();
  const rows: MediaRow[] = [];
  let offset = 0;
  let heading: Heading | undefined;
  let current: Photos | undefined;
  for (const [index, file] of media.entries()) {
    const label = groupDates ? dayLabel(file.created_at, today, yesterday) : '';
    if (groupDates && heading?.label !== label) {
      heading = {
        type: 'heading',
        key: 'date-' + file.id,
        offset,
        length: 54,
        label,
        count: 0,
      };
      rows.push(heading);
      offset += heading.length;
      current = undefined;
    }
    if (heading) heading.count++;
    if (!current || current.files.length === 3) {
      current = {
        type: 'photos',
        key: String(file.id),
        offset,
        length: stride,
        start: index,
        files: [],
      };
      rows.push(current);
      offset += stride;
    }
    current.files.push(file);
  }
  return rows;
}

export function mediaIndex(
  rows: MediaRow[],
  stride: number,
  horizontal: number,
  vertical: number,
) {
  const column = Math.floor(horizontal / stride);
  if (column < 0 || column >= 3) return -1;
  let first = 0;
  let last = rows.length - 1;
  while (first <= last) {
    const middle = Math.floor((first + last) / 2);
    const row = rows[middle];
    if (vertical < row.offset) last = middle - 1;
    else if (vertical >= row.offset + row.length) first = middle + 1;
    else return row.type === 'photos' && row.files[column] ? row.start + column : -1;
  }
  return -1;
}
