import {openStorage} from './database';

export function needsUpgrade() {
  const tables = openStorage().executeSync(`SELECT name FROM sqlite_master WHERE type='table'
    AND name IN ('app_settings','clipboard_pins')`).rows;
  return tables.length === 1 && tables[0].name === 'app_settings';
}

function backupPin() {
  return openStorage().executeSync(`SELECT value FROM app_settings
    WHERE key IN ('app_pin','clipboard_pin')
    ORDER BY CASE key WHEN 'app_pin' THEN 0 ELSE 1 END LIMIT 1`).rows[0]?.value;
}

export function backupNeedsPin() {
  return backupPin() !== undefined;
}

export function verifyBackupPin(pin: string) {
  return /^\d{4}$/.test(pin) && backupPin() === pin;
}

export async function snapshotDatabase(path: string) {
  await openStorage().execute('VACUUM INTO ?', [path]);
}
