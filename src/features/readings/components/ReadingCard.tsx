/**
 * @file src/presentation/components/ReadingCard.tsx
 * @description Capa de Presentación - Componente de tarjeta para mostrar un registro de lectura.
 * Llamado por: ReadingsListScreen.
 * Fin: Mostrar título, autor, formato, estado y fechas de la lectura con diseño adaptativo.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ReadingRecord } from '../../../domain/entities/ReadingRecord';
import { useLocale } from '../../../shared/i18n/LocaleContext';
import { useTheme } from '../../../shared/theme/ThemeContext';

interface ReadingCardProps {
  reading: ReadingRecord;
}

export const ReadingCard: React.FC<ReadingCardProps> = ({ reading }) => {
  const { colors } = useTheme();
  const { t } = useLocale();

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'completed':
        return { bg: '#DEF7EC', text: '#03543F', label: t('completed') };
      case 'in_progress':
        return { bg: '#E1EFFE', text: '#1E429F', label: t('inProgress') };
      case 'abandoned':
        return { bg: '#FDE8E8', text: '#9B1C1C', label: t('abandoned') };
      case 'paused':
        return { bg: '#FEF08A', text: '#713F12', label: t('paused') };
      default:
        return { bg: '#F3F4F6', text: '#374151', label: status };
    }
  };

  const badge = getStatusBadgeStyle(reading.readingStatus);

  return (
    <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {reading.title}
        </Text>
        <View style={[styles.badge, { backgroundColor: badge.bg }]}>
          <Text style={[styles.badgeText, { color: badge.text }]}>{badge.label}</Text>
        </View>
      </View>

      <Text style={[styles.author, { color: colors.subText }]} numberOfLines={1}>
        {reading.author}
      </Text>

      <View style={styles.footerRow}>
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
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
    borderTopColor: 'rgba(0,0,0,0.04)',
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

