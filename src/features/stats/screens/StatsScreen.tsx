/**
 * @file src/features/stats/screens/StatsScreen.tsx
 * @description Capa de Presentación (`features/stats`) - Pantalla de métricas y estadísticas.
 * Llamado por: Expo Router (`src/app/stats.tsx`).
 * Fin: Mostrar KPIs, alertas de abandono, barras nativas (`SimpleBarRow`) y tablas de texto/números.
 */

import type { ReadingFormat } from '@/domain/constants/readingFormats';
import type { ReadingLanguage } from '@/domain/constants/readingLanguages';
import { READING_LANGUAGE_LABELS } from '@/domain/constants/readingLanguages';
import type { ReadingStatus } from '@/domain/constants/readingStatuses';
import { SimpleBarRow } from '@/features/stats/components/SimpleBarRow';
import { useReadingMetrics } from '@/features/stats/hooks/useReadingMetrics';
import { useLocale } from '@/shared/i18n/LocaleContext';
import { useTheme } from '@/shared/theme/ThemeContext';
import React from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

type TranslateFn = ReturnType<typeof useLocale>['t'];
type TranslationKey = Parameters<TranslateFn>[0];

const safeLabel = (t: TranslateFn, key: string, fallback: string): string => {
  const value = t(key as TranslationKey);
  return value !== key ? value : fallback;
};

/**
 * Renderiza la pantalla de métricas con barras horizontales nativas y tablas para series densas.
 */
export const StatsScreen: React.FC = () => {
  const { colors } = useTheme();
  const { locale, t } = useLocale();
  const { metrics, loading, refreshing, hasError, reload } = useReadingMetrics();

  if (loading && !refreshing) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (hasError) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.text }]}>{t('errorLoading')}</Text>
        <TouchableOpacity
          style={[styles.retryButton, { backgroundColor: colors.primary }]}
          onPress={reload}
        >
          <Text style={[styles.retryButtonText, { color: colors.onPrimary }]}>{t('refresh')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const statusMeta = (status: ReadingStatus): { label: string; color: string } => {
    switch (status) {
      case 'completed':
        return { label: t('completed'), color: colors.status.completed.text };
      case 'in_progress':
        return { label: t('inProgress'), color: colors.status.in_progress.text };
      case 'paused':
        return { label: t('paused'), color: colors.status.paused.text };
      case 'abandoned':
        return { label: t('abandoned'), color: colors.status.abandoned.text };
    }
  };

  const formatMeta = (format: ReadingFormat): { label: string; color: string } =>
    format === 1
      ? { label: t('physical'), color: colors.primary }
      : { label: t('digital'), color: colors.status.in_progress.text };

  const languageMeta = (language: ReadingLanguage): { label: string; color: string } => ({
    label: READING_LANGUAGE_LABELS[language][locale],
    color: language === 'en' ? colors.primary : colors.status.completed.text,
  });

  const completedCount =
    metrics.byEffectiveStatus.find((item) => item.status === 'completed')?.count ?? 0;
  const inProgressCount =
    metrics.byEffectiveStatus.find((item) => item.status === 'in_progress')?.count ?? 0;
  const abandonedCount =
    metrics.byEffectiveStatus.find((item) => item.status === 'abandoned')?.count ?? 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={reload} tintColor={colors.primary} />
      }
    >
      <Text style={[styles.headerTitle, { color: colors.text }]}>{t('stats')}</Text>

      <View style={styles.grid}>
        <View style={[styles.kpiCard, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
          <Text style={[styles.kpiValue, { color: colors.primary }]}>{metrics.total}</Text>
          <Text style={[styles.kpiLabel, { color: colors.subText }]}>{t('readings')}</Text>
        </View>

        <View style={[styles.kpiCard, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
          <Text style={[styles.kpiValue, { color: colors.status.completed.text }]}>{completedCount}</Text>
          <Text style={[styles.kpiLabel, { color: colors.subText }]}>{t('completed')}</Text>
        </View>

        <View style={[styles.kpiCard, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
          <Text style={[styles.kpiValue, { color: colors.status.in_progress.text }]}>{inProgressCount}</Text>
          <Text style={[styles.kpiLabel, { color: colors.subText }]}>{t('inProgress')}</Text>
        </View>

        <View style={[styles.kpiCard, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
          <Text style={[styles.kpiValue, { color: colors.status.abandoned.text }]}>{abandonedCount}</Text>
          <Text style={[styles.kpiLabel, { color: colors.subText }]}>{t('abandoned')}</Text>
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {safeLabel(t, 'abandonmentAlerts', 'Abandonment alerts')}
        </Text>
        <View style={styles.tableRow}>
          <Text style={[styles.tableCellMain, { color: colors.status.paused.text }]}>
            {safeLabel(t, 'abandonmentWarning', '60+ days open')}
          </Text>
          <Text style={[styles.tableCellValue, { color: colors.text }]}>
            {metrics.abandonmentAlerts.warnCount}
          </Text>
        </View>
        <View style={[styles.tableRow, styles.lastRow]}>
          <Text style={[styles.tableCellMain, { color: colors.status.abandoned.text }]}>
            {safeLabel(t, 'autoAbandonedAlert', '90+ days open')}
          </Text>
          <Text style={[styles.tableCellValue, { color: colors.text }]}>
            {metrics.abandonmentAlerts.autoAbandonedCount}
          </Text>
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('status')}</Text>
        {metrics.byEffectiveStatus.map((item) => {
          const meta = statusMeta(item.status);
          return (
            <SimpleBarRow
              key={item.status}
              label={meta.label}
              count={item.count}
              percentage={item.percentage}
              barColor={meta.color}
            />
          );
        })}
      </View>

      <View style={[styles.section, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('format')}</Text>
        {metrics.byFormat.map((item) => {
          const meta = formatMeta(item.format);
          return (
            <SimpleBarRow
              key={item.format}
              label={meta.label}
              count={item.count}
              percentage={item.percentage}
              barColor={meta.color}
            />
          );
        })}
      </View>

      <View style={[styles.section, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('language')}</Text>
        {metrics.byLanguage.map((item) => {
          const meta = languageMeta(item.language);
          return (
            <SimpleBarRow
              key={item.language}
              label={meta.label}
              count={item.count}
              percentage={item.percentage}
              barColor={meta.color}
            />
          );
        })}
      </View>

      <View style={[styles.section, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {safeLabel(t, 'readingsByYear', 'By year')}
        </Text>
        {metrics.byYear.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.subText }]}>{t('noReadings')}</Text>
        ) : (
          metrics.byYear.map((row, idx) => (
            <View
              key={row.year}
              style={[styles.tableRow, idx === metrics.byYear.length - 1 && styles.lastRow]}
            >
              <Text style={[styles.tableCellMain, { color: colors.text }]}>{row.year}</Text>
              <Text style={[styles.tableCellValue, { color: colors.subText }]}>
                {t('started')}: {row.started} · {t('completed')}: {row.completed}
              </Text>
            </View>
          ))
        )}
      </View>

      <View style={[styles.section, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {safeLabel(t, 'topAuthors', 'Top authors')}
        </Text>
        {metrics.topAuthors.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.subText }]}>{t('noReadings')}</Text>
        ) : (
          metrics.topAuthors.map((row, idx) => (
            <View
              key={row.author}
              style={[styles.tableRow, idx === metrics.topAuthors.length - 1 && styles.lastRow]}
            >
              <Text style={[styles.tableCellMain, { color: colors.text }]} numberOfLines={1}>
                {row.author}
              </Text>
              <Text style={[styles.tableCellValue, { color: colors.subText }]}>
                {row.total} ({t('completed')}: {row.completed})
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  headerTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 16 },
  kpiCard: {
    width: '48%',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  kpiValue: { fontSize: 28, fontWeight: 'bold', marginBottom: 4 },
  kpiLabel: { fontSize: 13, fontWeight: '600' },
  section: { borderRadius: 12, padding: 16, borderWidth: 1, marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(128,128,128,0.18)',
    gap: 12,
  },
  lastRow: { borderBottomWidth: 0 },
  tableCellMain: { fontSize: 14, fontWeight: '600', flexShrink: 1 },
  tableCellValue: { fontSize: 13 },
  errorText: { fontSize: 14, textAlign: 'center', marginBottom: 16 },
  retryButton: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  retryButtonText: { fontWeight: '600' },
  emptyText: { fontSize: 13 },
});
