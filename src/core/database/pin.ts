import {getDatabase} from '.';

function readPin() {
  return getDatabase().executeSync("SELECT value FROM app_settings WHERE key = 'app_pin'")
    .rows[0]?.value;
}

export function hasPin() {
  return readPin() !== undefined;
}

export function checkPin(pin: string, setup: boolean) {
  if (!/^\d{4}$/.test(pin)) return false;
  const stored = readPin();
  if (stored !== undefined) return stored === pin;
  if (!setup) return false;
  getDatabase().executeSync("INSERT INTO app_settings(key, value) VALUES ('app_pin', ?)", [
    pin,
  ]);
  return true;
}

export function replacePin(current: string, next: string) {
  if (!/^\d{4}$/.test(current) || !/^\d{4}$/.test(next)) return false;
  return (
    getDatabase().executeSync(
      "UPDATE app_settings SET value=? WHERE key='app_pin' AND value=?",
      [next, current],
    ).rowsAffected === 1
  );
}

export function removePin(current: string) {
  if (!/^\d{4}$/.test(current)) return false;
  return (
    getDatabase().executeSync(
      `DELETE FROM app_settings WHERE key='app_pin' AND value=?
      AND NOT EXISTS (SELECT 1 FROM gallery_media)
      AND NOT EXISTS (SELECT 1 FROM gallery_folders)
      AND NOT EXISTS (SELECT 1 FROM clipboard_links WHERE is_private=1)
      AND NOT EXISTS (SELECT 1 FROM clipboard_folders WHERE is_private=1)
      AND NOT EXISTS (SELECT 1 FROM clipboard_tags WHERE is_private=1)
      AND NOT EXISTS (SELECT 1 FROM app_settings WHERE key='clipboard_pin')`,
      [current],
    ).rowsAffected === 1
  );
}
