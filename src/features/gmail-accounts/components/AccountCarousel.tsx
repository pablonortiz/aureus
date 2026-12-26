import React, {useEffect, useRef} from 'react';
import {FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View} from 'react-native';
import {colors, fontFamily} from '../../../core/theme';
import type {GmailAccountWithPlatforms} from '../../../core/types';
import {GmailCard} from './GmailCard';

interface CarouselProps {
  accounts: GmailAccountWithPlatforms[];
  current: number;
  hidden: boolean;
  onChange: (index: number) => void;
  onMenu: (account: GmailAccountWithPlatforms) => void;
  onBrowse: () => void;
}

export function AccountCarousel({
  accounts,
  current,
  hidden,
  onChange,
  onMenu,
  onBrowse,
}: CarouselProps) {
  const {width} = useWindowDimensions();
  const cardWidth = Math.min(width - (accounts.length === 1 ? 40 : 62), 460);
  const stride = cardWidth + 12;
  const list = useRef<FlatList<GmailAccountWithPlatforms>>(null);
  const offset = useRef(current * stride);
  useEffect(() => {
    if (Math.abs(offset.current - current * stride) > 1) {
      offset.current = current * stride;
      list.current?.scrollToOffset({offset: offset.current, animated: false});
    }
  }, [current, stride]);
  return (
    <View>
      <FlatList
        horizontal
        ref={list}
        data={accounts}
        keyExtractor={account => String(account.id)}
        showsHorizontalScrollIndicator={false}
        snapToInterval={stride}
        decelerationRate="fast"
        disableIntervalMomentum
        initialScrollIndex={current}
        getItemLayout={(_, index) => ({index, length: stride, offset: stride * index})}
        onMomentumScrollEnd={({nativeEvent}) => {
          offset.current = nativeEvent.contentOffset.x;
          const next = Math.round(offset.current / stride);
          onChange(Math.max(0, Math.min(next, accounts.length - 1)));
        }}
        contentContainerStyle={[styles.cards, {paddingRight: width - cardWidth - 20}]}
        renderItem={({item, index}) => (
          <GmailCard
            account={item}
            index={index}
            hidden={hidden}
            width={cardWidth}
            onMenu={() => onMenu(item)}
            onBrowse={onBrowse}
          />
        )}
      />
      <Pressable
        accessibilityLabel="Elegir cuenta"
        accessibilityRole="button"
        style={styles.dots}
        onPress={onBrowse}
      >
        {accounts.length > 7 ? (
          <Text style={styles.count}>
            {current + 1} de {accounts.length}
          </Text>
        ) : (
          accounts.map((account, index) => (
            <View
              key={account.id}
              style={[styles.dot, index === current && styles.selected]}
            />
          ))
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  cards: {paddingLeft: 20, gap: 12},
  dots: {
    height: 31,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  dot: {width: 6, height: 6, borderRadius: 4, backgroundColor: colors.borderGold},
  selected: {backgroundColor: colors.primary, width: 20},
  count: {fontFamily: fontFamily.medium, fontSize: 12, color: colors.textSecondary},
});
