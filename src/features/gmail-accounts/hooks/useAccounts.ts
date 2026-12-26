import {useEffect, useMemo, useState} from 'react';
import {Alert} from 'react-native';
import {getDatabase} from '../../../core/database';
import {useGmailStore} from '../store/useGmailStore';
import {filterPlatforms, type StatusFilter} from '../utils/accountSearch';

export function useAccounts() {
  const {accounts, loadAccounts, loadPlatforms, loading} = useGmailStore();
  const [index, setIndex] = useState(0);
  const [hidden, setHidden] = useState(
    () =>
      getDatabase().executeSync("SELECT value FROM app_settings WHERE key='hide_emails'")
        .rows[0]?.value === '1',
  );
  const [query, setQuery] = useState<string | null>(null);
  const [status, setStatus] = useState<StatusFilter>('all');
  useEffect(() => {
    Promise.all([loadAccounts(), loadPlatforms()]).catch(() =>
      Alert.alert('No se pudieron cargar las cuentas'),
    );
  }, [loadAccounts, loadPlatforms]);
  const current = Math.min(index, Math.max(0, accounts.length - 1));
  const account = accounts[current];
  const matches = useMemo(
    () =>
      filterPlatforms(query === null && account ? [account] : accounts, query || '', status),
    [accounts, account, query, status],
  );

  function toggleHidden() {
    try {
      getDatabase().executeSync(
        "INSERT OR REPLACE INTO app_settings(key, value) VALUES ('hide_emails', ?)",
        [hidden ? '0' : '1'],
      );
      setHidden(!hidden);
    } catch {
      if (!hidden) setHidden(true);
      Alert.alert('No se pudo guardar la preferencia', 'Revisá el espacio disponible.');
    }
  }
  return {
    accounts,
    account,
    loading,
    current,
    setIndex,
    hidden,
    toggleHidden,
    query,
    setQuery,
    status,
    setStatus,
    matches,
  };
}
