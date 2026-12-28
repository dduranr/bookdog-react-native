/**
 * @file src/features/readings/components/AuthorPicker.tsx
 * @description Capa de Presentación (`features/readings`) - Selector de autor con aviso de parecidos.
 * Llamado por: `ReadingFormScreen`.
 * Fin: Permitir elegir un autor existente o confirmar la creación de uno nuevo sin duplicados tácitos.
 */

import React from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useLocale } from '@/shared/i18n/LocaleContext';
import { useTheme } from '@/shared/theme/ThemeContext';

interface AuthorPickerProps {
  value: string;
  filteredAuthors: string[];
  similarAuthors: string[];
  confirmNewAuthor: boolean;
  onChangeText: (text: string) => void;
  onSelectAuthor: (author: string) => void;
  onConfirmNewAuthor: (confirmed: boolean) => void;
}

/**
 * Renderiza el selector de autores existentes y el aviso previo a crear un autor nuevo.
 *
 * @param props - Valor actual, coincidencias y controles de confirmación.
 * @returns Componente de selección de autor.
 */
export const AuthorPicker: React.FC<AuthorPickerProps> = ({
  value,
  filteredAuthors,
  similarAuthors,
  confirmNewAuthor,
  onChangeText,
  onSelectAuthor,
  onConfirmNewAuthor,
}) => {
  const { colors } = useTheme();
  const { t } = useLocale();

  const trimmed = value.trim();
  const hasExactMatch = filteredAuthors.some(
    (name) => name.toLowerCase() === trimmed.toLowerCase(),
  );
  const showNewAuthorSection = trimmed.length > 0 && !hasExactMatch;

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: colors.text }]}>{t('author')}</Text>
      <TextInput
        style={[
          styles.input,
          { backgroundColor: colors.cardBackground, color: colors.text, borderColor: colors.border },
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={t('authorPlaceholder')}
        placeholderTextColor={colors.subText}
        autoCapitalize="words"
      />

      {filteredAuthors.length > 0 && (
        <View style={[styles.suggestionsBox, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
          {filteredAuthors.slice(0, 6).map((authorName) => (
            <TouchableOpacity
              key={authorName}
              style={[styles.optionRow, { borderBottomColor: colors.border }]}
              onPress={() => onSelectAuthor(authorName)}
            >
              <Text style={[styles.optionText, { color: colors.text }]}>{authorName}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {showNewAuthorSection && (
        <View style={[styles.noticeBox, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
          <Text style={[styles.noticeTitle, { color: colors.primary }]}>
            {t('createNewAuthor')}: &ldquo;{trimmed}&rdquo;
          </Text>

          {similarAuthors.length > 0 && (
            <View style={styles.similarGroup}>
              <Text style={[styles.noticeSubtitle, { color: colors.subText }]}>
                {t('similarAuthorsPrompt')}
              </Text>
              <View style={styles.chipsRow}>
                {similarAuthors.slice(0, 5).map((candidate) => (
                  <TouchableOpacity
                    key={candidate}
                    style={[styles.chip, { borderColor: colors.border }]}
                    onPress={() => onSelectAuthor(candidate)}
                  >
                    <Text style={[styles.chipText, { color: colors.text }]}>{candidate}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity
                style={[
                  styles.confirmButton,
                  {
                    backgroundColor: confirmNewAuthor ? colors.primary : 'transparent',
                    borderColor: colors.primary,
                  },
                ]}
                onPress={() => onConfirmNewAuthor(!confirmNewAuthor)}
              >
                <Text
                  style={[
                    styles.confirmText,
                    { color: confirmNewAuthor ? colors.onPrimary : colors.primary },
                  ]}
                >
                  {confirmNewAuthor ? t('newAuthorConfirmed') : t('confirmNewAuthor')}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  input: { height: 46, borderRadius: 10, paddingHorizontal: 14, borderWidth: 1, fontSize: 15 },
  suggestionsBox: { borderWidth: 1, borderRadius: 10, marginTop: 6, overflow: 'hidden' },
  optionRow: { paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1 },
  optionText: { fontSize: 14 },
  noticeBox: { borderWidth: 1, borderRadius: 10, padding: 12, marginTop: 8 },
  noticeTitle: { fontSize: 13, fontWeight: '600' },
  similarGroup: { marginTop: 8 },
  noticeSubtitle: { fontSize: 12, marginBottom: 6 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  chip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 16, borderWidth: 1 },
  chipText: { fontSize: 12 },
  confirmButton: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, alignSelf: 'flex-start' },
  confirmText: { fontSize: 12, fontWeight: '600' },
});
