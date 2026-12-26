import React, {type ReactNode} from 'react';
import {Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Feather from 'react-native-vector-icons/Feather';
import type {RootStackParamList} from '../../app/navigation/types';
import {colors, fontFamily} from '../theme';

interface RoundButtonProps {
  label: string;
  icon: string;
  onPress: () => void;
  tone?: 'primary' | 'secondary' | 'plain' | 'accent';
}

export function RoundButton({label, icon, onPress, tone = 'secondary'}: RoundButtonProps) {
  const color =
    tone === 'primary'
      ? colors.onPrimary
      : tone === 'accent'
      ? colors.peach
      : colors.textPrimary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({pressed}) => [styles.button, pressed && styles.pressed]}
    >
      <View style={[styles.circle, styles[tone]]}>
        <Feather name={icon} size={tone === 'primary' ? 24 : 20} color={color} />
      </View>
    </Pressable>
  );
}

interface PageTitleProps {
  title: string;
  onAdd?: () => void;
  addLabel?: string;
  children?: ReactNode;
}

export function PageTitle({title, onAdd, addLabel, children}: PageTitleProps) {
  return (
    <View style={styles.titleRow}>
      <Text
        style={styles.title}
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {title}
      </Text>
      {children}
      {onAdd && (
        <RoundButton
          label={addLabel || 'Agregar'}
          icon="plus"
          tone="primary"
          onPress={onAdd}
        />
      )}
    </View>
  );
}

export function EclipseHeader({title, onAdd, addLabel, children}: PageTitleProps) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  return (
    <View style={{paddingTop: insets.top + 8}}>
      <View style={styles.brandRow}>
        <Image source={require('../../assets/images/aureus-logo.png')} style={styles.logo} />
        <Text style={styles.brand}>Aureus</Text>
        {children}
        <RoundButton
          label="Configuración"
          icon="settings"
          onPress={() => navigation.navigate('Settings')}
        />
      </View>
      <PageTitle title={title} onAdd={onAdd} addLabel={addLabel} />
    </View>
  );
}

const styles = StyleSheet.create({
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 20,
    paddingRight: 18,
    marginBottom: 14,
    gap: 4,
  },
  logo: {width: 32, height: 32, marginRight: 5},
  brand: {
    flex: 1,
    fontFamily: fontFamily.bold,
    fontSize: 22,
    letterSpacing: -0.6,
    color: colors.textPrimary,
  },
  titleRow: {
    paddingLeft: 20,
    paddingRight: 18,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    minHeight: 48,
  },
  title: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 36,
    fontFamily: fontFamily.bold,
    letterSpacing: -1.45,
    includeFontPadding: false,
  },
  button: {minHeight: 46, minWidth: 46, alignItems: 'center', justifyContent: 'center'},
  circle: {
    height: 40,
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
  },
  primary: {width: 44, height: 44, backgroundColor: colors.primary},
  secondary: {backgroundColor: colors.neutralDark},
  plain: {backgroundColor: colors.transparent},
  accent: {backgroundColor: colors.transparent},
  pressed: {opacity: 0.6},
});
