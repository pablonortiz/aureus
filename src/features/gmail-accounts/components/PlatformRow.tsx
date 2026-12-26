import React from 'react';
import {Image, Pressable, StyleSheet, Text, View} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Feather from 'react-native-vector-icons/Feather';
import {colors, fontFamily} from '../../../core/theme';
import {PLATFORM_STATUS_META} from '../utils/platformStatus';
import {accountEmail, type PlatformMatch} from '../utils/accountSearch';
import {accountTitle} from './GmailCard';

const brands = new Map<string, [string, string]>([
  ['spotify', ['spotify', '#1ed760']],
  ['github', ['github', colors.white]],
  ['discord', ['discord', '#8691ff']],
  ['instagram', ['instagram', '#ff789f']],
  ['netflix', ['netflix', '#ff4654']],
  ['steam', ['steam', colors.white]],
  ['youtube', ['youtube', '#ff5056']],
  ['dropbox', ['dropbox', '#709dff']],
  ['facebook', ['facebook', '#709dff']],
  ['whatsapp', ['whatsapp', '#52d689']],
  ['google', ['google', colors.white]],
  ['maps', ['google-maps', colors.successGreen]],
  ['apple', ['apple', colors.white]],
  ['twitch', ['twitch', '#bd94ff']],
  ['twitter', ['twitter', '#7eb4ff']],
  ['linkedin', ['linkedin', '#709dff']],
  ['reddit', ['reddit', '#ff8765']],
  ['microsoft', ['microsoft', colors.primary]],
]);

const openai = require('../../../assets/images/platforms/openai.png');
const logos = new Map<string, number>([
  ['notion', require('../../../assets/images/platforms/notion.png')],
  ['figma', require('../../../assets/images/platforms/figma.png')],
  ['vercel', require('../../../assets/images/platforms/vercel.png')],
  ['openai', openai],
  ['chatgpt', openai],
]);

function PlatformIcon({name}: {name: string}) {
  const title = name.trim().toLowerCase();
  const logo = logos.get(title);
  const brand = brands.get(title);
  return (
    <View style={styles.tile}>
      {logo ? (
        <Image source={logo} style={styles.logo} resizeMode="contain" />
      ) : brand ? (
        <MaterialCommunityIcons name={brand[0]} size={25} color={brand[1]} />
      ) : (
        <Text style={styles.initial}>{Array.from(name)[0]?.toUpperCase()}</Text>
      )}
    </View>
  );
}

interface RowProps {
  match: PlatformMatch;
  first: boolean;
  last: boolean;
  searching: boolean;
  hidden: boolean;
  onSelect: (match: PlatformMatch) => void;
}

export function PlatformRow({match, first, last, searching, hidden, onSelect}: RowProps) {
  const {account, platform} = match;
  const meta = PLATFORM_STATUS_META[platform.status];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onSelect(match)}
      style={({pressed}) => [
        styles.card,
        first && styles.first,
        last && styles.last,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.row, !last && styles.separator]}>
        <PlatformIcon name={platform.platform_name} />
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={2}>
            {platform.platform_name}
          </Text>
          {searching && (
            <Text numberOfLines={1} style={styles.email}>
              {hidden ? accountTitle(account) : accountEmail(account.email_prefix)}
            </Text>
          )}
        </View>
        <View style={styles.status}>
          <View style={[styles.dot, {backgroundColor: meta.color}]} />
          <Text style={[styles.label, {color: meta.color}]}>{meta.label}</Text>
        </View>
        <Feather name="chevron-right" size={16} color={colors.textSecondary} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {marginHorizontal: 20, paddingHorizontal: 15, backgroundColor: colors.cardDark},
  first: {borderTopLeftRadius: 22, borderTopRightRadius: 22},
  last: {borderBottomLeftRadius: 22, borderBottomRightRadius: 22},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    minHeight: 72,
  },
  separator: {borderColor: colors.borderSubtle, borderBottomWidth: 1},
  tile: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutralDark,
  },
  logo: {width: 23, height: 23},
  initial: {color: colors.primary, fontFamily: fontFamily.bold, fontSize: 19},
  info: {flex: 1, paddingLeft: 2, gap: 2},
  title: {color: colors.textPrimary, fontFamily: fontFamily.semiBold, fontSize: 15},
  email: {color: colors.textSecondary, fontFamily: fontFamily.regular, fontSize: 12},
  status: {flexDirection: 'row', alignItems: 'center', gap: 6},
  dot: {width: 6, height: 6, borderRadius: 4},
  label: {fontFamily: fontFamily.medium, fontSize: 12},
  pressed: {backgroundColor: colors.neutralDark},
});
