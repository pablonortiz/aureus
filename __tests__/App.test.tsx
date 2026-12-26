import 'react-native-gesture-handler/jestSetup';
import React from 'react';
import {NativeModules} from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import {needsUpgrade} from '../src/core/database/beforeUpdate';
import {getDatabase} from '../src/core/database';

jest.mock('react-native-reanimated', () => ({}));
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('react-native-video', () => 'Video');
jest.mock('react-native-image-picker', () => ({}));
jest.mock('@react-native-community/datetimepicker', () => 'DatePicker');
jest.mock('../src/features/gallery/services/vaultService', () => ({}));
jest.mock('../src/core/database/beforeUpdate', () => ({
  needsUpgrade: jest.fn(() => false),
}));
jest.mock('../src/core/database', () => ({
  getDatabase: jest.fn(() => ({
    execute: jest.fn().mockResolvedValue({rows: []}),
    executeSync: jest.fn().mockReturnValue({rows: []}),
  })),
}));

NativeModules.ShareReceiver = {
  getShareIntent: jest.fn().mockResolvedValue(null),
  addListener: jest.fn(),
  removeListeners: jest.fn(),
};
const App = require('../App').default;

function screenText(app: ReactTestRenderer.ReactTestRenderer) {
  return JSON.stringify(app.toJSON(), (key, value) => (key === 'props' ? undefined : value));
}

test('abre Cuentas y ofrece los cuatro accesos sin revelar la biblioteca', async () => {
  let app!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    app = ReactTestRenderer.create(<App />);
  });
  const dashboard = screenText(app);
  for (const tab of ['Cuentas', 'Clipboard', 'Calculadora', 'Más']) {
    expect(dashboard).toContain(tab);
  }
  expect(dashboard).not.toContain('Biblioteca');
  expect(dashboard).not.toContain('Galería Oculta');
  await ReactTestRenderer.act(async () => app.unmount());
}, 20000);

test('antes de migrar una instalación existente se puede hacer una copia', async () => {
  jest.mocked(needsUpgrade).mockReturnValueOnce(true);
  jest.mocked(getDatabase).mockClear();
  let app!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    app = ReactTestRenderer.create(<App />);
  });
  expect(getDatabase).not.toHaveBeenCalled();
  expect(screenText(app)).toContain('Crear una copia');
  await ReactTestRenderer.act(async () => app.unmount());
});

test('un error de almacenamiento no se presenta como una cuenta vacía', async () => {
  jest.mocked(needsUpgrade).mockImplementationOnce(() => {
    throw new Error('disk full');
  });
  let app!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    app = ReactTestRenderer.create(<App />);
  });
  const output = screenText(app);
  expect(output).toContain('Reintentar');
  expect(output).not.toContain('Tu primera cuenta');
  await ReactTestRenderer.act(async () => app.unmount());
});
