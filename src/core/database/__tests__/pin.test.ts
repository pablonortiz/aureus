import {checkPin, hasPin} from '../pin';

const mockExecute = jest.fn();
jest.mock('..', () => ({getDatabase: () => ({executeSync: mockExecute})}));

beforeEach(() => {
  mockExecute.mockReset().mockReturnValue({rows: []});
});

test('no se crea un PIN por error al intentar desbloquear', () => {
  expect(hasPin()).toBe(false);
  expect(checkPin('1234', false)).toBe(false);
  expect(mockExecute.mock.calls.some(([statement]) => statement.includes('INSERT'))).toBe(
    false,
  );
});

test('exige cuatro dígitos y preserva ceros iniciales', () => {
  expect(checkPin('12', true)).toBe(false);
  expect(checkPin('12ab', true)).toBe(false);
  expect(mockExecute).not.toHaveBeenCalled();
  expect(checkPin('0012', true)).toBe(true);
  expect(mockExecute).toHaveBeenLastCalledWith(expect.stringContaining('INSERT'), ['0012']);
});

test('un PIN existente no puede cambiarse desde el alta', () => {
  mockExecute.mockReturnValue({rows: [{value: '0023'}]});
  expect(hasPin()).toBe(true);
  expect(checkPin('0024', true)).toBe(false);
  expect(checkPin('0023', false)).toBe(true);
  expect(mockExecute.mock.calls.some(([statement]) => statement.includes('INSERT'))).toBe(
    false,
  );
});
