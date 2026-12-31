/**
 * @file src/features/readings/components/ReadingCard.tsx
 * @description Capa de Presentación (`features/readings`) - Tarjeta de lectura.
 * Llamado por: `ReadingsListScreen`.
 * Fin: Mostrar título, autor, formato, fechas, estado efectivo, alerta de abandono y accesos a edición/eliminación.
 */

import type { ReadingStatus } from '@/domain/constants/readingStatuses';
import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { getEffectiveStatus } from '@/domain/rules/getEffectiveStatus';
import { useLocale } from '@/shared/i18n/LocaleContext';
import { ThemeColors, useTheme } from '@/shared/theme/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AbandonmentAlertBadge } from './AbandonmentAlertBadge';

interface ReadingCardProps {
  reading: ReadingRecord;
  today: string;
  onPress?: (reading: ReadingRecord) => void;
  onDelete?: (reading: ReadingRecord) => void;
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
 * Renderiza la tarjeta de un registro de lectura con su estado efectivo, alerta de abandono y acciones opcionales.
 *
 * @param props - Lectura de dominio, fecha calendario (`YYYY-MM-DD`) y callbacks opcionales.
 * @returns Componente de tarjeta.
 */
export const ReadingCard: React.FC<ReadingCardProps> = ({ reading, today, onPress, onDelete }) => {
  const { colors } = useTheme();
  const { t } = useLocale();

  const effectiveStatus = getEffectiveStatus(reading, today);
  const badge = getStatusBadgeMeta(effectiveStatus, colors);

  const content = (
    <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {reading.title}
        </Text>
        <View style={styles.headerActions}>
          <View style={[styles.badge, { backgroundColor: badge.background }]}>
            <Text style={[styles.badgeText, { color: badge.text }]}>{t(badge.labelKey)}</Text>
          </View>
          {onDelete && (
            <TouchableOpacity
              onPress={() => onDelete(reading)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel={t('delete') !== 'delete' ? t('delete') : 'Delete'}
              style={styles.deleteIconButton}
            >
              <Ionicons name="trash-outline" size={18} color={colors.status.abandoned.text} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <Text style={[styles.author, { color: colors.subText }]} numberOfLines={1}>
        {reading.author}
      </Text>

      <AbandonmentAlertBadge reading={reading} today={today} />

      <View style={[styles.footerRow, { borderTopColor: colors.border }]}>
        <Text style={[styles.metaText, { color: colors.subText }]}>
          {reading.format === 1 ? t('physical') : t('digital')} • {reading.language.toUpperCase()}
        </Text>
        <View style={styles.footerRight}>
          <Text style={[styles.dateText, { color: colors.subText }]}>
            {t('started')}: {reading.startedOn}
          </Text>
          {onPress && (
            <Ionicons name="chevron-forward" size={16} color={colors.subText} />
          )}
        </View>
      </View>
    </View>
  );

  if (!onPress) return content;

  return (
    <TouchableOpacity
      onPress={() => onPress(reading)}
      activeOpacity={0.8}
      accessibilityRole="button"
    >
      {content}
    </TouchableOpacity>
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  deleteIconButton: {
    padding: 2,
  },
  author: {
    fontSize: 14,
    marginBottom: 10,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 8,
    gap: 12,
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '500',
  },
  dateText: {
    fontSize: 12,
  },
});
