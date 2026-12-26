import React from 'react';
import {Image, Pressable, StyleSheet, Text, View} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import {copyText} from '../../../core/utils/copyText';
import {colors, fontFamily} from '../../../core/theme';
import type {GmailAccountWithPlatforms} from '../../../core/types';
import {accountEmail} from '../utils/accountSearch';
import {statusCountLabel} from '../utils/platformStatus';

const covers = [
  require('../../../assets/images/eclipse.jpg'),
  require('../../../assets/images/arch.jpg'),
  require('../../../assets/images/road.jpg'),
];

function summary(account: GmailAccountWithPlatforms) {
  if (!account.totalCount) return 'Sin plataformas';
  const segments = [];
  if (account.createdCount) segments.push(statusCountLabel('created', account.createdCount));
  if (account.pendingCount) segments.push(statusCountLabel('pending', account.pendingCount));
  if (account.finishedCount)
    segments.push(statusCountLabel('finished', account.finishedCount));
  return segments.join('  ·  ');
}

export function accountTitle(account: GmailAccountWithPlatforms) {
  return account.label || `Cuenta ${String(account.id).padStart(2, '0')}`;
}

interface CardProps {
  account: GmailAccountWithPlatforms;
  index: number;
  width: number;
  hidden: boolean;
  onMenu: () => void;
  onBrowse: () => void;
}

export function GmailCard({account, index, width, hidden, onMenu, onBrowse}: CardProps) {
  const compact = width < 292;
  const email = accountEmail(account.email_prefix);
  const copy = () => {
    copyText(email, hidden);
  };
  return (
    <View
      style={[
        styles.card,
        compact && styles.compact,
        {width, minHeight: Math.max(142, Math.min(218, width * 0.59))},
      ]}
    >
      <Image source={covers[index % covers.length]} style={styles.art} />
      <Image
        source={require('../../../assets/images/shade.png')}
        resizeMode="stretch"
        style={styles.art}
      />
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ver todas las cuentas"
          style={styles.badge}
          hitSlop={9}
          onPress={onBrowse}
        >
          <Text numberOfLines={1} style={styles.alias}>
            {accountTitle(account)}
          </Text>
          <Feather name="chevron-down" size={14} color={colors.white} />
        </Pressable>
        <Pressable
          onPress={onMenu}
          accessibilityLabel="Opciones de cuenta"
          accessibilityRole="button"
          hitSlop={10}
          style={styles.menu}
        >
          <Feather name="more-horizontal" size={19} color={colors.white} />
        </Pressable>
      </View>
      <Pressable
        onPress={copy}
        accessibilityRole="button"
        accessibilityLabel={hidden ? 'Copiar correo' : `Copiar ${email}`}
        style={({pressed}) => [styles.info, pressed && styles.pressed]}
      >
        <View style={styles.text}>
          <Text
            numberOfLines={1}
            ellipsizeMode="middle"
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            style={styles.email}
          >
            {hidden ? '••••••••@gmail.com' : email}
          </Text>
          <Text style={[styles.summary, compact && styles.small]} numberOfLines={2}>
            {summary(account)}
          </Text>
        </View>
        <Feather name="copy" size={21} color={colors.white} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    justifyContent: 'space-between',
    overflow: 'hidden',
    backgroundColor: colors.cardDark,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: 34,
  },
  compact: {gap: 13},
  small: {fontSize: 11},
  art: {position: 'absolute', width: '100%', height: '100%'},
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 14,
    paddingHorizontal: 16,
    gap: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 20,
    borderColor: 'rgba(255,255,255,0.32)',
    borderWidth: 1,
    backgroundColor: 'rgba(10,14,31,0.46)',
  },
  alias: {flexShrink: 1, color: colors.white, fontFamily: fontFamily.medium, fontSize: 12},
  menu: {
    backgroundColor: 'rgba(10,14,31,0.42)',
    width: 33,
    height: 33,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {padding: 17, flexDirection: 'row', alignItems: 'center', gap: 12},
  text: {flex: 1, gap: 3},
  email: {
    fontFamily: fontFamily.semiBold,
    color: colors.white,
    fontSize: 19,
    letterSpacing: -0.4,
  },
  summary: {fontFamily: fontFamily.medium, fontSize: 13, color: '#e2e5f6'},
  pressed: {opacity: 0.6},
});
