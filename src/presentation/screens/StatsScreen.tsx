/**
 * @file src/presentation/screens/StatsScreen.tsx
 * @description Capa de Presentación - Pantalla de métricas y estadísticas de lectura.
 * Llamado por: Expo Router (`src/app/stats.tsx`).
 * Fin: Mostrar métricas acumuladas y distribución de lecturas de forma simple y nativa.
 */

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ReadingRepositoryImpl } from '../../data/repositories/ReadingRepositoryImpl';
import { ReadingRecord } from '../../domain/entities/ReadingRecord';
import { useLocale } from '../i18n/LocaleContext';
import { useTheme } from '../theme/ThemeContext';

const repository = new ReadingRepositoryImpl();

export const StatsScreen: React.FC = () => {
  const { colors } = useTheme();
  const { t } = useLocale();

  const [readings, setReadings] = useState<ReadingRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    repository.getReadings()
      .then(setReadings)
      .catch(() => setReadings([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const total = readings.length;
  const completed = readings.filter((r) => r.readingStatus === 'completed').length;
  const inProgress = readings.filter((r) => r.readingStatus === 'in_progress').length;
  const abandoned = readings.filter((r) => r.readingStatus === 'abandoned').length;
  const physical = readings.filter((r) => r.format === 1).length;
  const digital = readings.filter((r) => r.format === 2).length;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <Text style={[styles.headerTitle, { color: colors.text }]}>{t('stats')}</Text>

      <View style={styles.grid}>
        <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
          <Text style={[styles.cardValue, { color: colors.primary }]}>{total}</Text>
          <Text style={[styles.cardLabel, { color: colors.subText }]}>{t('readings')}</Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
          <Text style={[styles.cardValue, { color: '#03543F' }]}>{completed}</Text>
          <Text style={[styles.cardLabel, { color: colors.subText }]}>{t('completed')}</Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
          <Text style={[styles.cardValue, { color: '#1E429F' }]}>{inProgress}</Text>
          <Text style={[styles.cardLabel, { color: colors.subText }]}>{t('inProgress')}</Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
          <Text style={[styles.cardValue, { color: '#9B1C1C' }]}>{abandoned}</Text>
          <Text style={[styles.cardLabel, { color: colors.subText }]}>{t('abandoned')}</Text>
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('format')}</Text>
        <View style={styles.rowBetween}>
          <Text style={[styles.rowLabel, { color: colors.subText }]}>{t('physical')}</Text>
          <Text style={[styles.rowValue, { color: colors.text }]}>{physical} ({total ? Math.round((physical / total) * 100) : 0}%)</Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={[styles.rowLabel, { color: colors.subText }]}>{t('digital')}</Text>
          <Text style={[styles.rowValue, { color: colors.text }]}>{digital} ({total ? Math.round((digital / total) * 100) : 0}%)</Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  card: {
    width: '48%',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  cardValue: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  section: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.04)',
  },
  rowLabel: {
    fontSize: 14,
  },
  rowValue: {
    fontSize: 14,
    fontWeight: '600',
  },
});
