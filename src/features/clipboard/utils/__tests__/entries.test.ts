import type {ClipboardLink} from '../../../../core/types';
import {matchesEntry, entryText} from '../entries';

const note: ClipboardLink = {
  id: 3,
  title: 'Viaje',
  content: 'Código de embarque',
  url: '',
  type: 'note',
  folder_id: 1,
  folder_name: 'Vacaciones',
  notes: 'Lunes',
  category_id: null,
  created_at: '',
  updated_at: '',
  tags: [{id: 5, name: 'Avión', is_private: false}],
  is_private: false,
};

test.each(['VIAJE', 'codigo', 'lunes', 'vacacion', 'avion', ''])(
  'busca %s sin depender de mayúsculas o tildes',
  term => {
    expect(matchesEntry(note, term)).toBe(true);
  },
);
test('copia el contenido de las notas y la URL de los enlaces', () => {
  expect(entryText(note)).toBe('Código de embarque');
  expect(entryText({...note, type: 'link', url: 'https://example.com'})).toBe(
    'https://example.com',
  );
});
test('no incluye registros ajenos al término', () => {
  expect(matchesEntry(note, 'receta')).toBe(false);
});
