import {formatNumber, initial, pressKey, matchesCode} from '../calculator';

function enter(keys: string) {
  return Array.from(keys).reduce(pressKey, initial);
}

test.each([
  ['6×6=', '36'],
  ['25−5×2=', '40'],
  ['2+0×3=', '6'],
  ['4×+3=', '7'],
  ['1,2,3+0,1=', '1.33'],
  ['32⌫+1=', '4'],
  ['25+2=+1=', '28'],
  ['4÷0=', 'Error'],
  ['4÷0=3+2=', '5'],
  ['45C7×5=', '35'],
  ['200%10=', '20'],
  ['200+10%=', '220'],
  ['0,1+0,2=', '0.3'],
])('%s da %s', (keys, expected) => {
  expect(enter(keys).display).toBe(expected);
});

test('solo una operación completa produce un resultado', () => {
  for (const keys of ['36=', '6×=', '6×6', '6×6=C', '4÷0=']) {
    expect(enter(keys).evaluated).toBe(false);
  }
  expect(enter('6×6=').evaluated).toBe(true);
});

test('conserva la coma decimal mientras se escribe', () => {
  expect(formatNumber('12345.')).toBe('12.345,');
  expect(formatNumber('-12345.67')).toBe('-12.345,67');
});

test('respeta la precisión de los códigos existentes en 1.x', () => {
  expect(matchesCode(enter('1÷3='), '0.3333333333')).toBe(true);
  expect(matchesCode(enter('1234567890123456+0='), '1234567890123456')).toBe(true);
  expect(matchesCode(enter('6×6='), '36')).toBe(true);
  expect(matchesCode(enter('36='), '36')).toBe(false);
  expect(matchesCode(enter('4÷0='), 'Error')).toBe(false);
  expect(matchesCode(enter('5×3='), '36')).toBe(false);
});
