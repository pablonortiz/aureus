import {makeRows, mediaIndex} from '../mediaRows';

function file(id, created) {
  return {id, created_at: created};
}

const media = [
  file(1, '2026-12-19T11:00:00'),
  file(2, '2026-12-19T09:00:00'),
  file(3, '2026-12-18T23:30:00'),
  file(4, '2026-12-18T20:00:00'),
  file(5, '2026-12-18T15:00:00'),
  file(6, '2026-12-18T12:00:00'),
  file(7, '2025-12-01T18:00:00'),
];
const today = new Date(2026, 11, 19, 15);

test('separa fechas locales sin perder filas incompletas y cuenta cada día', () => {
  const rows = makeRows(media, 100, true, today);
  const headings = rows.filter(row => row.type === 'heading');
  expect(headings.map(row => row.label)).toEqual(['Hoy', 'Ayer', '1 dic 2025']);
  expect(headings.map(row => row.count)).toEqual([2, 4, 1]);
  expect(
    rows
      .filter(row => row.type === 'photos')
      .flatMap(row => row.files.map(entry => entry.id)),
  ).toEqual([1, 2, 3, 4, 5, 6, 7]);
});

test('seleccionar por arrastre omite encabezados y casillas vacías', () => {
  const rows = makeRows(media, 100, true, today);
  expect(mediaIndex(rows, 100, 0, 10)).toBe(-1);
  expect(mediaIndex(rows, 100, 102, rows[1].offset + 1)).toBe(1);
  expect(mediaIndex(rows, 100, 210, rows[1].offset + 1)).toBe(-1);
  expect(mediaIndex(rows, 100, 210, rows[3].offset + 1)).toBe(4);
  expect(mediaIndex(rows, 100, 20, rows[6].offset + 2)).toBe(6);
  expect(mediaIndex(rows, 100, 20, 9000)).toBe(-1);
});

test('orden por tamaño conserva la grilla corrida sin fechas', () => {
  const rows = makeRows(media, 100, false, today);
  expect(rows.map(row => row.offset)).toEqual([0, 100, 200]);
  expect(mediaIndex(rows, 100, 44, 210)).toBe(6);
  expect(makeRows([], 100, true, today)).toEqual([]);
});
