/**
 * @file src/features/readings/components/AbandonmentAlertBadge.tsx
 * @description Capa de Presentación (`features/readings`) - Insignia de alerta de abandono.
 * Llamado por: `ReadingCard` y pantallas de lectura.
 * Fin: Mostrar el aviso de antigüedad para lecturas abiertas (`warn` > 60 días, `auto_abandoned` > 90 días)
 * usando únicamente componentes nativos de React Native, `@expo/vector-icons` y `getAbandonmentAlert`.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { getAbandonmentAlert } from '@/domain/rules/getAbandonmentAlert';
import { useLocale } from '@/shared/i18n/LocaleContext';
import { useTheme } from '@/shared/theme/ThemeContext';

interface AbandonmentAlertBadgeProps {
  reading: ReadingRecord;
  today: string;
}

/**
 * Renderiza la insignia de alerta de abandono cuando `getAbandonmentAlert` devuelve `warn` o `auto_abandoned`.
 *
 * @param props - Lectura a evaluar y fecha calendario de referencia (`YYYY-MM-DD`).
 * @returns Insignia nativa o `null` si no aplica aviso.
 */
export const AbandonmentAlertBadge: React.FC<AbandonmentAlertBadgeProps> = ({ reading, today }) => {
  const { colors } = useTheme();
  const { t } = useLocale();

  const alert = getAbandonmentAlert(reading, today);
  if (alert === 'none') return null;

  const isAutoAbandoned = alert === 'auto_abandoned';
  const palette = isAutoAbandoned ? colors.status.abandoned : colors.status.paused;
  const iconName = isAutoAbandoned ? 'alert-circle-outline' : 'time-outline';
  const label = isAutoAbandoned
    ? (t('autoAbandonedAlert') !== 'autoAbandonedAlert' ? t('autoAbandonedAlert') : '90+ days open')
    : (t('abandonmentWarning') !== 'abandonmentWarning' ? t('abandonmentWarning') : '60+ days open');

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: palette.background,
          borderColor: palette.text,
        },
      ]}
      accessibilityRole="text"
      accessibilityLabel={label}
    >
      <Ionicons name={iconName} size={13} color={palette.text} />
      <Text style={[styles.text, { color: palette.text }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    marginBottom: 8,
  },
  text: {
    fontSize: 11,
    fontWeight: '600',
  },
});
