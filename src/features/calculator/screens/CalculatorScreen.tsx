import React, {useRef, useState} from 'react';
import {Pressable, StyleSheet, Text, View, useWindowDimensions} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Feather from 'react-native-vector-icons/Feather';
import {colors, fontFamily} from '../../../core/theme';
import {EclipseHeader} from '../../../core/components/EclipseHeader';
import {getDatabase} from '../../../core/database';
import type {RootStackParamList} from '../../../app/navigation/types';
import {formatNumber, initial, matchesCode, pressKey} from '../calculator';

const rows = [
  ['C', '⌫', '%', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '−'],
  ['1', '2', '3', '+'],
  ['0', ',', '='],
];

function Key({symbol, onPress}: {symbol: string; onPress: (symbol: string) => void}) {
  const equals = symbol === '=';
  const number = /^[0-9,]$/.test(symbol);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={symbol === '⌫' ? 'Borrar cifra' : symbol}
      onPress={() => onPress(symbol)}
      style={({pressed}) => [
        styles.key,
        symbol === '0' && styles.double,
        number && styles.number,
        equals && styles.equals,
        pressed && styles.pressed,
      ]}
    >
      {symbol === '⌫' ? (
        <Feather name="delete" size={23} color={colors.primary} />
      ) : (
        <Text style={[styles.keyText, number && styles.digit, equals && styles.equalSign]}>
          {symbol}
        </Text>
      )}
    </Pressable>
  );
}

export function CalculatorScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {height, width} = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [calculation, setCalculation] = useState(initial);
  const latest = useRef(initial);
  const compact = height - insets.top - insets.bottom < 620;

  const press = (symbol: string) => {
    const previous = latest.current;
    const next = pressKey(previous, symbol);
    if (symbol === '=' && next.evaluated && next !== previous) {
      const code = getDatabase().executeSync(
        "SELECT value FROM app_settings WHERE key = 'gallery_secret_code'",
      ).rows[0]?.value;
      if (matchesCode(next, code)) {
        latest.current = initial;
        setCalculation(initial);
        navigation.navigate('Gallery');
        return;
      }
    }
    latest.current = next;
    setCalculation(next);
  };

  return (
    <View style={styles.container}>
      {!compact && <EclipseHeader title="Calculadora" />}
      <View
        style={[
          styles.content,
          compact && {paddingTop: insets.top + 4},
          width > height && styles.landscape,
        ]}
      >
        <View style={styles.screen}>
          {!!calculation.expression && (
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.expression}>
              {calculation.expression}
            </Text>
          )}
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[styles.display, compact && styles.small]}
          >
            {formatNumber(calculation.display)}
          </Text>
        </View>
        <View style={[styles.pad, {maxHeight: Math.min(510, width * 1.1)}]}>
          {rows.map(row => (
            <View key={row[0]} style={styles.row}>
              {row.map(symbol => (
                <Key key={symbol} symbol={symbol} onPress={press} />
              ))}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.backgroundDark},
  content: {flex: 1, paddingHorizontal: 20, paddingBottom: 20, gap: 14},
  landscape: {flexDirection: 'row', paddingBottom: 8},
  screen: {flex: 1, alignItems: 'flex-end', justifyContent: 'flex-end', minHeight: 52},
  expression: {fontSize: 19, fontFamily: fontFamily.medium, color: colors.textSecondary},
  display: {
    fontSize: 66,
    letterSpacing: -2,
    color: colors.textPrimary,
    fontFamily: fontFamily.medium,
    includeFontPadding: false,
  },
  small: {fontSize: 42},
  pad: {flex: 3.3, gap: 10},
  row: {flex: 1, flexDirection: 'row', gap: 10},
  key: {
    flex: 1,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutralDark,
  },
  double: {flex: 2, flexBasis: 10},
  number: {backgroundColor: colors.cardDark},
  equals: {backgroundColor: colors.primary},
  keyText: {
    fontSize: 24,
    fontFamily: fontFamily.semiBold,
    color: colors.primary,
    includeFontPadding: false,
  },
  digit: {color: colors.textPrimary},
  equalSign: {color: colors.onPrimary},
  pressed: {opacity: 0.65, transform: [{scale: 0.96}]},
});
