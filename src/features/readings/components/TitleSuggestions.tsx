/**
 * @file src/features/readings/components/TitleSuggestions.tsx
 * @description Capa de Presentación (`features/readings`) - Sugerencias de título y duplicados.
 * Llamado por: `ReadingFormScreen`.
 * Fin: Reutilizar títulos previos del mismo autor y alertar sobre posibles duplicados por fecha.
 */

import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { useLocale } from '@/shared/i18n/LocaleContext';
import { useTheme } from '@/shared/theme/ThemeContext';

interface TitleSuggestionsProps {
  suggestions: ReadingRecord[];
  duplicateWarning: ReadingRecord | null;
  onUseTitle: (title: string) => void;
}

/**
 * Muestra títulos previos del autor seleccionado y avisos de posible duplicado.
 *
 * @param props - Coincidencias en memoria, posible duplicado y callback de selección.
 * @returns Componente de sugerencias.
 */
export const TitleSuggestions: React.FC<TitleSuggestionsProps> = ({
  suggestions,
  duplicateWarning,
  onUseTitle,
}) => {
  const { colors } = useTheme();
  const { t } = useLocale();

  if (suggestions.length === 0 && !duplicateWarning) return null;

  return (
    <View style={styles.container}>
      {duplicateWarning && (
        <View
          style={[
            styles.warningBox,
            { backgroundColor: colors.status.paused.background, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.warningText, { color: colors.status.paused.text }]}>
            {t('possibleDuplicateWarning')} ({duplicateWarning.startedOn})
          </Text>
        </View>
      )}

      {suggestions.length > 0 && (
        <View style={[styles.box, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
          <Text style={[styles.heading, { color: colors.subText }]}>{t('similarTitlesHeading')}</Text>
          {suggestions.slice(0, 4).map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.row, { borderTopColor: colors.border }]}
              onPress={() => onUseTitle(item.title)}
            >
              <Text style={[styles.titleText, { color: colors.text }]} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={[styles.actionText, { color: colors.primary }]}>{t('useTitleAction')}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginTop: 6, marginBottom: 14 },
  warningBox: { borderWidth: 1, borderRadius: 8, padding: 10, marginBottom: 8 },
  warningText: { fontSize: 12, fontWeight: '600' },
  box: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 4 },
  heading: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1 },
  titleText: { fontSize: 13, flex: 1, marginRight: 8 },
  actionText: { fontSize: 12, fontWeight: '600' },
});
