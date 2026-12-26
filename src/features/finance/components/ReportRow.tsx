import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import {colors, fontFamily} from '../../../core/theme';
import type {Movement} from '../services/mercadoPago';

interface RowProps {
  movement: Movement;
  selected: boolean;
  onToggle: () => void;
}

export function ReportRow({movement, selected, onToggle}: RowProps) {
  const {date, title, cents, possibleDuplicate, operation, review} = movement;
  const amount = (Math.abs(cents) / 100).toLocaleString('es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{checked: selected}}
      onPress={onToggle}
      style={[styles.row, selected && styles.selected]}
    >
      <Feather
        name={selected ? 'check-square' : 'square'}
        color={selected ? colors.primary : colors.textMuted}
        size={21}
      />
      <View style={styles.details}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        <Text style={styles.subtitle}>
          {date.split('-').reverse().join('/')} · {operation}
        </Text>
        {review && (
          <Text style={styles.warning}>
            {possibleDuplicate ? 'Posible duplicado' : 'Revisar'}
          </Text>
        )}
      </View>
      <Text style={[styles.amount, cents > 0 && styles.income]}>
        {cents < 0 ? '−' : '+'} ${amount}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 18,
    gap: 12,
    backgroundColor: colors.cardDark,
  },
  selected: {backgroundColor: colors.selection},
  details: {flex: 1, gap: 4},
  title: {fontFamily: fontFamily.semiBold, color: colors.textPrimary, fontSize: 15},
  subtitle: {fontFamily: fontFamily.regular, fontSize: 12, color: colors.textSecondary},
  warning: {fontFamily: fontFamily.medium, fontSize: 12, color: colors.peach},
  amount: {
    fontFamily: fontFamily.bold,
    fontSize: 14,
    color: colors.textPrimary,
    flexShrink: 1,
    maxWidth: '46%',
  },
  income: {color: colors.successGreen},
});
