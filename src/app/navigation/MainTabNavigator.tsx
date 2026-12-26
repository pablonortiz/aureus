import React from 'react';
import {StyleSheet, View} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {colors, fontFamily} from '../../core/theme';
import {AccountsScreen} from '../../features/gmail-accounts/screens/AccountsScreen';
import {CalculatorScreen} from '../../features/calculator/screens/CalculatorScreen';
import {ClipboardScreen} from '../../features/clipboard/screens/ClipboardScreen';
import {useClipboardStore} from '../../features/clipboard/store/useClipboardStore';
import {ModulesScreen} from '../../features/modules/screens/ModulesScreen';
import type {MainTabParamList} from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

function tabIcon(name: string) {
  const Glyph = name === 'calculator-variant-outline' ? MaterialCommunityIcons : Feather;
  return function TabIcon({color, focused}: {color: string; focused: boolean}) {
    return (
      <View style={[styles.icon, focused && styles.selected]}>
        <Glyph name={name} size={21} color={color} />
      </View>
    );
  };
}

const accountsIcon = tabIcon('at-sign');
const clipboardIcon = tabIcon('clipboard');
const calculatorIcon = tabIcon('calculator-variant-outline');
const moreIcon = tabIcon('grid');

export function MainTabNavigator() {
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenListeners={{
        state: event => {
          const {routes, index} = event.data.state;
          const clipboard = useClipboardStore.getState();
          if (routes[index].name !== 'Clipboard' && clipboard.isVaultUnlocked) {
            clipboard.lockVault();
          }
        },
      }}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarStyle: [
          styles.bar,
          {height: 72 + insets.bottom, paddingBottom: 7 + insets.bottom},
        ],
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarLabelStyle: styles.label,
        tabBarLabelPosition: 'below-icon',
      }}
    >
      <Tab.Screen
        name="Cuentas"
        component={AccountsScreen}
        options={{tabBarIcon: accountsIcon}}
      />
      <Tab.Screen
        name="Clipboard"
        component={ClipboardScreen}
        options={{tabBarIcon: clipboardIcon}}
      />
      <Tab.Screen
        name="Calculadora"
        component={CalculatorScreen}
        options={{tabBarIcon: calculatorIcon}}
      />
      <Tab.Screen
        name="Mas"
        component={ModulesScreen}
        options={{tabBarLabel: 'Más', tabBarIcon: moreIcon}}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.navBarDark,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingTop: 5,
    elevation: 0,
  },
  icon: {
    width: 58,
    height: 32,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {backgroundColor: colors.selection},
  label: {fontFamily: fontFamily.semiBold, fontSize: 11},
});
