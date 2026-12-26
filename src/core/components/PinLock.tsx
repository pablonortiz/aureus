import React from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Feather from 'react-native-vector-icons/Feather';
import {colors, fontFamily} from '../theme';
import {usePin, type PinAction} from './usePin';
import {RoundButton} from './EclipseHeader';

interface PinLockProps {
  action?: PinAction;
  onUnlock: () => void;
  onExit: () => void;
}

const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'delete'];

export function PinLock({onUnlock, onExit, action = 'unlock'}: PinLockProps) {
  const insets = useSafeAreaInsets();
  const {pin, press, title, error, setup} = usePin(action, onUnlock);
  return (
    <View style={[styles.page, {paddingTop: insets.top + 8}]}>
      <View style={styles.back}>
        <RoundButton icon="arrow-left" tone="plain" label="Volver" onPress={onExit} />
      </View>
      <ScrollView contentContainerStyle={[styles.body, {paddingBottom: insets.bottom + 24}]}>
        <View style={styles.lock}>
          <Feather name="lock" size={26} color={colors.primary} />
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={[styles.hint, !!error && styles.error]} accessibilityLiveRegion="polite">
          {error ||
            (setup
              ? 'Elegí cuatro dígitos para el acceso privado.'
              : action === 'remove'
              ? 'Confirmá para eliminar el PIN.'
              : 'Acceso privado')}
        </Text>
        <View style={styles.dots}>
          {[0, 1, 2, 3].map(index => (
            <View key={index} style={[styles.dot, index < pin.length && styles.filled]} />
          ))}
        </View>
        <View style={styles.pad}>
          {digits.map(digit =>
            digit ? (
              <Pressable
                key={digit}
                accessibilityRole="button"
                accessibilityLabel={digit === 'delete' ? 'Borrar cifra' : digit}
                onPress={() => press(digit)}
                style={({pressed}) => [styles.key, pressed && styles.pressed]}
              >
                {digit === 'delete' ? (
                  <Feather name="delete" size={22} color={colors.primary} />
                ) : (
                  <Text style={styles.digit}>{digit}</Text>
                )}
              </Pressable>
            ) : (
              <View key="space" style={styles.empty} />
            ),
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {flex: 1, backgroundColor: colors.backgroundDark},
  back: {alignSelf: 'flex-start', marginLeft: 10},
  body: {flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18},
  lock: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.selection,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 28,
    letterSpacing: -1,
    color: colors.textPrimary,
  },
  hint: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 5,
  },
  error: {color: colors.dangerRed},
  dots: {flexDirection: 'row', gap: 17, marginVertical: 29},
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.textMuted,
  },
  filled: {backgroundColor: colors.primary, borderColor: colors.primary},
  pad: {
    width: '100%',
    maxWidth: 280,
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 13,
  },
  key: {
    width: '28%',
    height: 65,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cardDark,
  },
  digit: {fontFamily: fontFamily.semiBold, fontSize: 25, color: colors.textPrimary},
  empty: {width: '28%'},
  pressed: {backgroundColor: colors.selection},
});
