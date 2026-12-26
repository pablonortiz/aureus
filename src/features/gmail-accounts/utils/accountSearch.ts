import type {
  AccountPlatform,
  GmailAccountWithPlatforms,
  PlatformStatus,
} from '../../../core/types';
import {searchText} from '../../../core/utils/searchText';

export type StatusFilter = 'all' | PlatformStatus;
export type PlatformMatch = {
  account: GmailAccountWithPlatforms;
  platform: AccountPlatform;
};

export function gmailPrefix(input: string) {
  const value = input
    .trim()
    .toLowerCase()
    .replace(/@gmail\.com$/, '');
  return value && !/[\s@]/.test(value) ? value : null;
}

export function accountEmail(prefix: string) {
  return /@gmail\.com$/i.test(prefix) ? prefix : `${prefix}@gmail.com`;
}

export function filterPlatforms(
  accounts: GmailAccountWithPlatforms[],
  query: string,
  status: StatusFilter,
): PlatformMatch[] {
  const matches: PlatformMatch[] = [];
  const term = searchText(query);
  for (const account of accounts) {
    const found =
      !term ||
      searchText(`${account.label} ${accountEmail(account.email_prefix)}`).includes(term);
    for (const platform of account.platforms) {
      if (status !== 'all' && platform.status !== status) continue;
      if (found || searchText(platform.platform_name).includes(term)) {
        matches.push({account, platform});
      }
    }
  }
  return matches;
}
