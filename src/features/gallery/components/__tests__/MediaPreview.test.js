import React from 'react';
import {Image, NativeModules, Platform} from 'react-native';
import {act, create} from 'react-test-renderer';

jest.mock('react-native-vector-icons/Feather', () => 'Feather');
jest.mock('@dr.pogodin/react-native-fs', () => ({DocumentDirectoryPath: '/private'}));
jest.mock('react-native-create-thumbnail', () => ({createThumbnail: jest.fn()}));

Platform.OS = 'android';
const generate = jest.fn();
NativeModules.VaultImport = {generateThumbnail: generate};
const {MediaPreview} = require('../MediaPreview');
const {vaultService} = require('../../services/vaultService');

let view;
async function mount(type = 'video') {
  const file = {filename: 'sample.vault', media_type: type, vault_path: '/private/sample.vault'};
  await act(async () => {
    view = create(<MediaPreview file={file} />);
  });
}

function failImage() {
  view.root.findByType(Image).props.onError();
}

afterEach(async () => {
  await act(async () => view?.unmount());
  view = null;
  generate.mockReset();
});

test('a missing video shows a placeholder without retrying', async () => {
  generate.mockResolvedValueOnce(null);
  await mount();
  await act(async () => failImage());
  expect(JSON.stringify(view.toJSON())).toContain('Video');
  expect(generate).toHaveBeenCalledTimes(1);
});

test('a damaged video shows a placeholder and the next video can still load', async () => {
  generate.mockRejectedValueOnce(new Error('setDataSource failed')).mockResolvedValueOnce('ok.jpg');
  await mount();
  await act(async () => failImage());
  expect(JSON.stringify(view.toJSON())).toContain('Video');
  expect(generate).toHaveBeenCalledWith('sample.vault');
  await expect(vaultService.generateThumbnail('next.vault')).resolves.toBe('ok.jpg');
});

test('retries the image once, even when the first request emits duplicate errors', async () => {
  generate.mockResolvedValueOnce('sample.jpg');
  await mount();
  await act(async () => {
    failImage();
    failImage();
  });
  expect(view.root.findByType(Image).props.source.uri).toMatch(/sample\.vault\.jpg$/);
  await act(async () => failImage());
  expect(JSON.stringify(view.toJSON())).toContain('Video');
  expect(generate).toHaveBeenCalledTimes(1);
});

test('scrolling a cell offscreen cancels its queued decode', async () => {
  let finish;
  generate.mockImplementationOnce(
    () =>
      new Promise(resolve => {
        finish = resolve;
      }),
  );
  const active = vaultService.generateThumbnail('active.vault');
  await mount();
  await act(async () => failImage());
  expect(generate).toHaveBeenCalledTimes(1);
  await act(async () => view.unmount());
  view = null;
  finish(null);
  await active;
  generate.mockResolvedValueOnce('visible.jpg');
  await expect(vaultService.generateThumbnail('visible.vault')).resolves.toBe('visible.jpg');
  expect(generate.mock.calls).toEqual([['active.vault'], ['visible.vault']]);
});

test('photos never invoke the video decoder', async () => {
  await mount('image');
  await act(async () => failImage());
  expect(JSON.stringify(view.toJSON())).toContain('Sin vista previa');
  expect(generate).not.toHaveBeenCalled();
});
