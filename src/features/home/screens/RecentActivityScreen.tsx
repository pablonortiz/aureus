import React from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {colors, fontFamily} from '../../../core/theme';
import {Icon} from '../../../core/components';
import {useRecentActivity} from '../hooks/useRecentActivity';

export function RecentActivityScreen() {
  const {activities, loading} = useRecentActivity(20);
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {!loading && !activities.length && (
        <Text style={styles.subtitle}>Sin actividad reciente.</Text>
      )}
      {activities.map(activity => (
        <View key={activity.id} style={styles.row}>
          <Icon name={activity.icon} size={21} />
          <View style={styles.info}>
            <Text style={styles.title} numberOfLines={2}>
              {activity.title}
            </Text>
            <Text style={styles.subtitle}>{activity.module}</Text>
          </View>
          <Text
            style={[
              styles.subtitle,
              activity.statusColor ? {color: activity.statusColor} : null,
            ]}
          >
            {activity.status}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.backgroundDark},
  content: {padding: 20, paddingBottom: 40},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderColor: colors.borderSubtle,
  },
  info: {flex: 1, gap: 4},
  title: {fontFamily: fontFamily.semiBold, color: colors.textPrimary, fontSize: 15},
  subtitle: {fontFamily: fontFamily.regular, color: colors.textSecondary, fontSize: 13},
});
