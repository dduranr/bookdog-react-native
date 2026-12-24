/**
 * @file src/features/readings/components/ReadingCard.tsx
 * @description Capa de Presentación (`features/readings`) - Tarjeta de lectura.
 * Llamado por: `ReadingsListScreen`.
 * Fin: Mostrar título, autor, formato, fechas y estado efectivo usando colores del tema.
 */

import { ReadingRecord, ReadingStatus } from '@/domain/entities/ReadingRecord';
import { getEffectiveStatus } from '@/domain/rules/getEffectiveStatus';
import { useLocale } from '@/shared/i18n/LocaleContext';
import { ThemeColors, useTheme } from '@/shared/theme/ThemeContext';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface ReadingCardProps {
  reading: ReadingRecord;
  today: string;
}

const getStatusBadgeMeta = (status: ReadingStatus, colors: ThemeColors) => {
  switch (status) {
    case 'completed':
      return { ...colors.status.completed, labelKey: 'completed' as const };
    case 'in_progress':
      return { ...colors.status.in_progress, labelKey: 'inProgress' as const };
    case 'abandoned':
      return { ...colors.status.abandoned, labelKey: 'abandoned' as const };
    case 'paused':
      return { ...colors.status.paused, labelKey: 'paused' as const };
  }
};

/**
 * Renderiza la tarjeta de un registro de lectura con su estado efectivo.
 *
 * @param props - Lectura de dominio y fecha calendario de referencia (`YYYY-MM-DD`).
 * @returns Componente de tarjeta.
 */
export const ReadingCard: React.FC<ReadingCardProps> = ({ reading, today }) => {
  const { colors } = useTheme();
  const { t } = useLocale();

  const effectiveStatus = getEffectiveStatus(reading, today);
  const badge = getStatusBadgeMeta(effectiveStatus, colors);

  return (
    <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {reading.title}
        </Text>
        <View style={[styles.badge, { backgroundColor: badge.background }]}>
          <Text style={[styles.badgeText, { color: badge.text }]}>{t(badge.labelKey)}</Text>
        </View>
      </View>

      <Text style={[styles.author, { color: colors.subText }]} numberOfLines={1}>
        {reading.author}
      </Text>

      <View style={[styles.footerRow, { borderTopColor: colors.border }]}>
        <Text style={[styles.metaText, { color: colors.subText }]}>
          {reading.format === 1 ? t('physical') : t('digital')} • {reading.language.toUpperCase()}
        </Text>
        <Text style={[styles.dateText, { color: colors.subText }]}>
          {t('started')}: {reading.startedOn}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  author: {
    fontSize: 14,
    marginBottom: 12,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '500',
  },
  dateText: {
    fontSize: 12,
  },
});
