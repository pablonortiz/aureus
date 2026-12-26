import React, {useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import Feather from 'react-native-vector-icons/Feather';
import {colors, fontFamily} from '../../../core/theme';
import {EclipseHeader} from '../../../core/components/EclipseHeader';
import {ActionSheet} from '../../../core/components/ActionSheet';
import type {RootStackParamList} from '../../../app/navigation/types';

const modules = [
  {
    title: 'Buscador',
    hint: 'Encontrá el origen de una imagen',
    icon: 'crosshair',
    route: 'SourceFinder',
  },
  {
    title: 'Finanzas',
    hint: 'Gastos, ingresos y vencimientos',
    icon: 'credit-card',
    route: 'Finance',
  },
  {
    title: 'Tareas',
    hint: 'Listas, recordatorios y rutinas',
    icon: 'check-square',
    route: 'Tasks',
  },
  {title: 'Enfoque', hint: 'Sesiones de concentración', icon: 'clock', route: 'Focus'},
  {title: 'Radar', hint: 'Consultas y búsquedas guardadas', icon: 'radio', route: 'Radar'},
] as const;

const preferences = [
  {title: 'Perfil', icon: 'user', route: 'Profile'},
  {title: 'Actividad reciente', icon: 'activity', route: 'RecentActivity'},
  {title: 'Configuración y privacidad', icon: 'settings', route: 'Settings'},
] as const;

type MenuRow = (typeof modules)[number] | (typeof preferences)[number];

function Menu({options}: {options: readonly MenuRow[]}) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return (
    <View style={styles.group}>
      {options.map((option, index) => (
        <Pressable
          accessibilityRole="button"
          key={option.route}
          onPress={() => navigation.navigate(option.route)}
          style={({pressed}) => [
            styles.row,
            index > 0 && styles.separator,
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.tile}>
            <Feather name={option.icon} size={20} color={colors.primary} />
          </View>
          <View style={styles.info}>
            <Text style={styles.title}>{option.title}</Text>
            {'hint' in option && <Text style={styles.hint}>{option.hint}</Text>}
          </View>
          <Feather name="chevron-right" color={colors.textSecondary} size={18} />
        </Pressable>
      ))}
    </View>
  );
}

export function ModulesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [showActions, setShowActions] = useState(false);
  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <EclipseHeader
        title="Más"
        addLabel="Acciones rápidas"
        onAdd={() => setShowActions(true)}
      />
      <Menu options={modules} />
      <Text accessibilityRole="header" style={styles.heading}>
        Preferencias
      </Text>
      <Menu options={preferences} />
      {showActions && (
        <ActionSheet
          title="Acciones rápidas"
          onClose={() => setShowActions(false)}
          actions={[
            {
              title: 'Nueva tarea',
              icon: 'check-square',
              onPress: () => navigation.navigate('AddTask'),
            },
            {
              title: 'Guardar link o nota',
              icon: 'clipboard',
              onPress: () => navigation.navigate('AddItem', {}),
            },
            {
              title: 'Registrar movimiento',
              icon: 'credit-card',
              onPress: () => navigation.navigate('AddTransaction'),
            },
            {
              title: 'Sesión de enfoque',
              icon: 'clock',
              onPress: () => navigation.navigate('Focus'),
            },
            {
              title: 'Agregar cuenta',
              icon: 'at-sign',
              onPress: () => navigation.navigate('AddGmail'),
            },
            {
              title: 'Buscar fuente',
              icon: 'search',
              onPress: () => navigation.navigate('SourceFinder'),
            },
          ]}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {flex: 1, backgroundColor: colors.backgroundDark},
  content: {paddingBottom: 24},
  heading: {
    fontFamily: fontFamily.bold,
    fontSize: 22,
    color: colors.textPrimary,
    letterSpacing: -0.6,
    marginHorizontal: 20,
    marginTop: 24,
    marginBottom: 14,
  },
  group: {
    marginHorizontal: 20,
    backgroundColor: colors.cardDark,
    borderRadius: 22,
    paddingHorizontal: 16,
  },
  row: {flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 15},
  separator: {borderTopWidth: 1, borderColor: colors.borderSubtle},
  tile: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutralDark,
  },
  info: {flex: 1, gap: 3},
  title: {fontFamily: fontFamily.semiBold, color: colors.textPrimary, fontSize: 16},
  hint: {fontFamily: fontFamily.regular, color: colors.textSecondary, fontSize: 13},
  pressed: {opacity: 0.6},
});
