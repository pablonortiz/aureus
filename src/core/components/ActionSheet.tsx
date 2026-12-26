import React, {type ReactNode} from 'react';
import {Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Feather from 'react-native-vector-icons/Feather';
import {colors, fontFamily} from '../theme';
import {RoundButton} from './EclipseHeader';

interface SheetAction {
  key?: number | string;
  icon: string;
  title: string;
  onPress: () => void;
  danger?: boolean;
}

interface ActionSheetProps {
  title: string;
  onClose: () => void;
  actions: SheetAction[];
  children?: ReactNode;
}

export function ActionSheet({title, actions, onClose, children}: ActionSheetProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          accessibilityLabel="Cerrar"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View style={[styles.panel, {paddingBottom: insets.bottom + 14}]}>
          <View style={styles.heading}>
            <Text numberOfLines={2} style={styles.title}>
              {title}
            </Text>
            <RoundButton label="Cerrar menú" icon="x" onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" bounces={false}>
            {children}
            {actions.map(action => (
              <Pressable
                key={action.key ?? action.title}
                accessibilityRole="button"
                onPress={() => {
                  onClose();
                  action.onPress();
                }}
                style={({pressed}) => [styles.action, pressed && styles.pressed]}
              >
                <Feather
                  name={action.icon}
                  size={20}
                  color={action.danger ? colors.dangerRed : colors.primary}
                />
                <Text style={[styles.actionText, action.danger && styles.danger]}>
                  {action.title}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(5,6,13,0.72)'},
  panel: {
    backgroundColor: colors.backgroundDark,
    maxHeight: '86%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
  },
  heading: {flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12},
  title: {
    flex: 1,
    fontFamily: fontFamily.bold,
    color: colors.textPrimary,
    fontSize: 22,
    letterSpacing: -0.6,
  },
  action: {
    flexDirection: 'row',
    gap: 15,
    alignItems: 'center',
    minHeight: 58,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderSubtle,
  },
  actionText: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: 16,
    color: colors.textPrimary,
  },
  danger: {color: colors.dangerRed},
  pressed: {opacity: 0.6},
});
