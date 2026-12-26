import React from 'react';
import {Alert} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../../../app/navigation/types';
import {ActionSheet} from '../../../core/components/ActionSheet';
import type {GmailAccountWithPlatforms} from '../../../core/types';
import {useGmailStore} from '../store/useGmailStore';
import {accountEmail, type PlatformMatch} from '../utils/accountSearch';
import {accountTitle} from './GmailCard';
import {PlatformStatusSheet} from './PlatformStatusSheet';
import {AddPlatformToAccountSheet} from './AddPlatformToAccountSheet';

type Account = GmailAccountWithPlatforms;
export type AccountSheet =
  | {type: 'menu' | 'add'; account: Account}
  | {type: 'platform'; match: PlatformMatch}
  | {type: 'browse'}
  | {type: 'new'; account?: Account};

interface SheetProps {
  sheet: AccountSheet;
  hidden: boolean;
  onChange: (sheet: AccountSheet | null) => void;
  onChoose: (index: number) => void;
}

function confirmRemoval(title: string, description: string, remove: () => void) {
  Alert.alert(title, description, [
    {text: 'Cancelar', style: 'cancel'},
    {text: 'Quitar', style: 'destructive', onPress: remove},
  ]);
}

export function AccountSheets({sheet, hidden, onChange, onChoose}: SheetProps) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    accounts,
    platforms,
    deleteAccount,
    setPlatformStatus,
    removePlatformFromAccount,
    addPlatformToAccount,
  } = useGmailStore();
  const close = () => onChange(null);
  const name = (account: Account) =>
    hidden ? accountTitle(account) : accountEmail(account.email_prefix);
  const save = (operation: Promise<void>) => {
    close();
    operation.catch(() =>
      Alert.alert('No se pudo guardar', 'Revisá la cuenta e intentá de nuevo.'),
    );
  };

  if (sheet.type === 'browse') {
    return (
      <ActionSheet
        title="Elegir cuenta"
        onClose={close}
        actions={accounts.map((account, index) => ({
          title: hidden
            ? `${accountTitle(account)} · ${index + 1}`
            : `${accountTitle(account)} · ${name(account)}`,
          icon: 'at-sign',
          onPress: () => onChoose(index),
        }))}
      />
    );
  }
  if (sheet.type === 'platform') {
    const {account, platform} = sheet.match;
    return (
      <PlatformStatusSheet
        visible
        platform={platform}
        email={name(account)}
        onSelect={status => save(setPlatformStatus(account.id, platform.platform_id, status))}
        onRemove={() =>
          confirmRemoval(
            'Quitar plataforma',
            `¿Quitás ${platform.platform_name} de ${name(
              account,
            )}? Se perderá su estado en esta cuenta.`,
            () => save(removePlatformFromAccount(account.id, platform.platform_id)),
          )
        }
        onClose={close}
      />
    );
  }

  if (sheet.type === 'new') {
    const {account} = sheet;
    return (
      <ActionSheet
        title="Agregar"
        onClose={close}
        actions={[
          {
            title: 'Cuenta de Gmail',
            icon: 'at-sign',
            onPress: () => navigation.navigate('AddGmail'),
          },
          ...(account
            ? [
                {
                  title: 'Plataforma a esta cuenta',
                  icon: 'plus-circle',
                  onPress: () => onChange({type: 'add', account}),
                },
              ]
            : []),
          {
            title: 'Plataforma a todas las cuentas',
            icon: 'layers',
            onPress: () => navigation.navigate('AddPlatform'),
          },
          {
            title: 'Gestionar plataformas',
            icon: 'sliders',
            onPress: () => navigation.navigate('ManagePlatforms'),
          },
        ]}
      />
    );
  }
  const {account} = sheet;
  if (sheet.type === 'menu') {
    return (
      <ActionSheet
        title={name(account)}
        onClose={close}
        actions={[
          {
            title: 'Editar alias',
            icon: 'edit-3',
            onPress: () => navigation.navigate('AddGmail', {accountId: account.id}),
          },
          {
            title: 'Agregar plataforma',
            icon: 'plus-circle',
            onPress: () => onChange({type: 'add', account}),
          },
          {
            title: 'Gestionar plataformas',
            icon: 'sliders',
            onPress: () => navigation.navigate('ManagePlatforms'),
          },
          {
            title: 'Quitar cuenta de Aureus',
            icon: 'trash-2',
            danger: true,
            onPress: () =>
              confirmRemoval(
                'Quitar de Aureus',
                `¿Quitás ${name(account)} y sus ${
                  account.totalCount
                } estados? Esta acción solo afecta el registro local y no se puede deshacer.`,
                () => save(deleteAccount(account.id)),
              ),
          },
        ]}
      />
    );
  }

  const names = new Set(
    account.platforms.map(platform => platform.platform_name.toLowerCase()),
  );
  return (
    <AddPlatformToAccountSheet
      visible
      email={name(account)}
      availablePlatforms={platforms.filter(
        platform => !names.has(platform.name.toLowerCase()),
      )}
      accountPlatformNames={names}
      onClose={close}
      onAdd={platform => save(addPlatformToAccount(account.id, platform))}
    />
  );
}
