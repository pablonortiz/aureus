import {accountEmail, filterPlatforms, gmailPrefix} from '../accountSearch';
import type {GmailAccountWithPlatforms, PlatformStatus} from '../../../../core/types';

function account(
  id: number,
  name: string,
  status: PlatformStatus,
): GmailAccountWithPlatforms {
  return {
    id,
    label: name,
    email_prefix: `demo${id}`,
    created_at: '',
    updated_at: '',
    platforms: [{platform_id: 5, platform_name: 'GitHub', status}],
    totalCount: 1,
    allFinished: false,
    pendingCount: 0,
    createdCount: 0,
    finishedCount: 0,
  };
}

const accounts = [account(1, 'Música', 'created'), account(2, 'Trabajo', 'pending')];

test('acepta la dirección completa y evita duplicar el dominio', () => {
  expect(gmailPrefix('  Luna.Demo@Gmail.com ')).toBe('luna.demo');
  expect(gmailPrefix('luna.demo')).toBe('luna.demo');
  expect(gmailPrefix('hola@otro.test')).toBeNull();
  expect(gmailPrefix('hola mundo')).toBeNull();
  expect(gmailPrefix('@gmail.com')).toBeNull();
  expect(accountEmail('luna.demo@gmail.com')).toBe('luna.demo@gmail.com');
});

test('busca en todas las cuentas, respeta el estado y conserva los IDs', () => {
  expect(filterPlatforms(accounts, 'github', 'all').map(match => match.account.id)).toEqual([
    1, 2,
  ]);
  expect(filterPlatforms(accounts, ' GIT ', 'created')[0].account.id).toBe(1);
  expect(filterPlatforms(accounts, 'github', 'finished')).toHaveLength(0);
  expect(filterPlatforms(accounts, 'musica', 'all')[0].account.id).toBe(1);
  expect(filterPlatforms(accounts, 'DEMO2@gmail.com', 'pending')[0].account.id).toBe(2);
  expect(filterPlatforms(accounts.slice(0, 1), '', 'all')).toHaveLength(1);
});
