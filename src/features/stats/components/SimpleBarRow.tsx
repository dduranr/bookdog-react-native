import { useTheme } from '@/shared/theme/ThemeContext';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface SimpleBarRowProps {
  label: string;
  count: number;
  percentage: number;
  barColor: string;
}

export const SimpleBarRow: React.FC<SimpleBarRowProps> = ({
  label,
  count,
  percentage,
  barColor,
}) => {
  const { colors } = useTheme();
  const clampedWidth = `${Math.max(0, Math.min(100, percentage))}%` as const;

  return (
    <View style={styles.row}>
      <View style={styles.header}>
        <Text style={[styles.label, { color: colors.text }]} numberOfLines={1}>
          {label}
        </Text>
        <Text style={[styles.value, { color: colors.subText }]}>
          {count} ({percentage}%)
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.border }]}>
        <View style={[styles.fill, { width: clampedWidth, backgroundColor: barColor }]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { marginBottom: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4, gap: 8 },
  label: { fontSize: 13, fontWeight: '600', flexShrink: 1 },
  value: { fontSize: 12 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
});