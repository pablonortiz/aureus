import {useClipboardStore} from '../useClipboardStore';

const mockExecute = jest.fn();
jest.mock('../../../../core/database', () => ({
  getDatabase: () => ({execute: mockExecute}),
}));

beforeEach(() => {
  mockExecute.mockResolvedValue({rows: []});
  useClipboardStore.setState({isPrivateMode: true, isVaultUnlocked: true});
});

test('locking removes private folders, tags and previous filters', () => {
  useClipboardStore.setState({
    folders: [
      {
        id: 1,
        name: 'sample',
        icon: null,
        color: null,
        is_private: true,
        created_at: '',
      },
    ],
    activeTags: [1],
    activeFolder: 1,
  });
  useClipboardStore.getState().lockVault();
  expect(useClipboardStore.getState()).toMatchObject({
    isPrivateMode: false,
    isVaultUnlocked: false,
    folders: [],
    tags: [],
    links: [],
    activeTags: [],
    activeFolder: null,
  });
});

test('an old response cannot put private links back into the public view', async () => {
  mockExecute.mockResolvedValueOnce({
    rows: [{id: 1, title: 'draft', is_private: 1}],
  });
  const pending = useClipboardStore.getState().loadLinks();
  useClipboardStore.getState().lockVault();
  await pending;
  expect(useClipboardStore.getState().links).toEqual([]);
});

test('private mode requires a successful unlock', () => {
  useClipboardStore.getState().lockVault();
  useClipboardStore.getState().setPrivateMode(true);
  expect(useClipboardStore.getState().isPrivateMode).toBe(false);
});
