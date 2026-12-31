/**
 * @file src/features/readings/screens/ReadingFormScreen.tsx
 * @description Capa de Presentación (`features/readings`) - Pantalla compartida para crear, editar y eliminar lecturas.
 * Llamado por: `src/app/readings/new.tsx` y `src/app/readings/[id]/edit.tsx`.
 * Fin: Capturar, validar, guardar y eliminar lecturas con confirmación, teclado accesible y toast.
 */

import type { ReadingFormat } from '@/domain/constants/readingFormats';
import { READING_LANGUAGE_LABELS, READING_LANGUAGES } from '@/domain/constants/readingLanguages';
import type { ReadingStatus } from '@/domain/constants/readingStatuses';
import { AuthorPicker } from '@/features/readings/components/AuthorPicker';
import { TitleSuggestions } from '@/features/readings/components/TitleSuggestions';
import { ReadingFormMode, useReadingForm } from '@/features/readings/hooks/useReadingForm';
import { useLocale } from '@/shared/i18n/LocaleContext';
import { useTheme } from '@/shared/theme/ThemeContext';
import { toastBus } from '@/shared/ui/toastBus';
import { router, useFocusEffect } from 'expo-router';
import React, { type ComponentRef, useCallback, useRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

type ScrollViewRef = ComponentRef<typeof ScrollView>;

const STATUS_OPTIONS: ReadingStatus[] = ['in_progress', 'completed', 'paused', 'abandoned'];
const FORMAT_OPTIONS: ReadingFormat[] = [1, 2];

export interface ReadingFormScreenProps {
  mode: ReadingFormMode;
  readingId?: string;
}

/**
 * Pantalla compartida de formulario de lecturas para alta (`create`), edición (`edit`) y eliminación.
 *
 * @param props - Modo del formulario e identificador opcional cuando se edita.
 * @returns Componente de formulario móvil.
 */
export const ReadingFormScreen: React.FC<ReadingFormScreenProps> = ({ mode, readingId }) => {
  const { colors } = useTheme();
  const { locale, t } = useLocale();
  const scrollViewRef = useRef<ScrollViewRef>(null);

  const {
    values,
    loadStatus,
    submitting,
    deleting,
    validationCodes,
    submitErrorKind,
    confirmNewAuthor,
    authorsState,
    similarState,
    setTitle,
    setAuthor,
    setFormat,
    setLanguage,
    setStartedOn,
    setFinishedOn,
    setReadingStatus,
    setConfirmNewAuthor,
    applySuggestedTitle,
    resetForm,
    submit,
    remove,
  } = useReadingForm({ mode, readingId });

  const isBusy = submitting || deleting;

  useFocusEffect(
    useCallback(() => {
      if (mode === 'create') {
        resetForm();
      }
      scrollViewRef.current?.scrollTo({ y: 0, animated: false });
    }, [mode, resetForm]),
  );

  const handleSave = useCallback(async (): Promise<void> => {
    const saved = await submit();
    if (saved) {
      const key = mode === 'edit' ? 'readingUpdated' : 'readingCreated';
      const fallback = mode === 'edit' ? `Updated "${saved.title}"` : `Saved "${saved.title}"`;
      const successMessage = t(key) !== key ? t(key) : fallback;
      toastBus.show(successMessage, 'success');
      if (mode === 'create') {
        resetForm();
      }
      router.back();
    }
  }, [mode, resetForm, submit, t]);

  const executeDelete = useCallback(async (): Promise<void> => {
    const deleted = await remove();
    if (deleted) {
      const key = 'readingDeleted';
      const titleLabel = values.title.trim() || readingId || '';
      const fallback = titleLabel ? `Deleted "${titleLabel}"` : 'Reading deleted';
      const successMessage = t(key) !== key ? t(key) : fallback;
      toastBus.show(successMessage, 'success');
      router.back();
    }
  }, [readingId, remove, t, values.title]);

  const handleDeletePress = useCallback((): void => {
    const title = t('deleteReadingTitle') !== 'deleteReadingTitle'
      ? t('deleteReadingTitle')
      : 'Delete reading';
    const message = t('deleteReadingConfirm') !== 'deleteReadingConfirm'
      ? t('deleteReadingConfirm')
      : 'This action cannot be undone. Do you want to delete this reading?';
    const cancelLabel = t('cancel') !== 'cancel' ? t('cancel') : 'Cancel';
    const deleteLabel = t('delete') !== 'delete' ? t('delete') : 'Delete';

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(`${title}

      ${message}`)) {
        void executeDelete();
      }
      return;
    }

    Alert.alert(title, message, [
      { text: cancelLabel, style: 'cancel' },
      { text: deleteLabel, style: 'destructive', onPress: () => void executeDelete() },
    ]);
  }, [executeDelete, t]);

  const handleFinishedFocus = useCallback((): void => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 120);
  }, []);

  const statusLabel = (status: ReadingStatus): string => {
    switch (status) {
      case 'in_progress':
        return t('inProgress');
      case 'completed':
        return t('completed');
      case 'paused':
        return t('paused');
      case 'abandoned':
        return t('abandoned');
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 96 : 64}
    >
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
      >
        {loadStatus === 'loading' && (
          <View style={styles.inlineLoader}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.helperText, { color: colors.subText }]}>{t('loading')}</Text>
          </View>
        )}

        {mode === 'edit' && loadStatus === 'error' && (
          <View style={[styles.errorBox, { backgroundColor: colors.status.abandoned.background, borderColor: colors.border }]}>
            <Text style={[styles.errorText, { color: colors.status.abandoned.text }]}>
              {t('errorLoading')}
            </Text>
          </View>
        )}

        <AuthorPicker
          value={values.author}
          filteredAuthors={authorsState.filteredAuthorNames}
          similarAuthors={authorsState.similarAuthors}
          confirmNewAuthor={confirmNewAuthor}
          onChangeText={setAuthor}
          onSelectAuthor={setAuthor}
          onConfirmNewAuthor={setConfirmNewAuthor}
        />

        <Text style={[styles.label, { color: colors.text }]}>{t('title')}</Text>
        <TextInput
          style={[
            styles.input,
            { backgroundColor: colors.cardBackground, color: colors.text, borderColor: colors.border },
          ]}
          value={values.title}
          onChangeText={setTitle}
          placeholder={t('titlePlaceholder')}
          placeholderTextColor={colors.subText}
        />

        <TitleSuggestions
          suggestions={similarState.suggestions}
          duplicateWarning={similarState.duplicateWarning}
          onUseTitle={applySuggestedTitle}
        />

        <Text style={[styles.label, { color: colors.text }]}>{t('format')}</Text>
        <View style={styles.rowWrap}>
          {FORMAT_OPTIONS.map((fmt) => {
            const active = values.format === fmt;
            return (
              <TouchableOpacity
                key={fmt}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.cardBackground,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => setFormat(fmt)}
              >
                <Text style={{ color: active ? colors.onPrimary : colors.text, fontWeight: '600' }}>
                  {fmt === 1 ? t('physical') : t('digital')}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.label, { color: colors.text }]}>{t('language')}</Text>
        <View style={styles.rowWrap}>
          {READING_LANGUAGES.map((lang) => {
            const active = values.language === lang;
            return (
              <TouchableOpacity
                key={lang}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.cardBackground,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => setLanguage(lang)}
              >
                <Text style={{ color: active ? colors.onPrimary : colors.text, fontWeight: '600' }}>
                  {READING_LANGUAGE_LABELS[lang][locale]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.label, { color: colors.text }]}>{t('started')} (YYYY-MM-DD)</Text>
        <TextInput
          style={[
            styles.input,
            { backgroundColor: colors.cardBackground, color: colors.text, borderColor: colors.border },
          ]}
          value={values.startedOn}
          onChangeText={setStartedOn}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.subText}
        />

        <Text style={[styles.label, { color: colors.text }]}>{t('status')}</Text>
        <View style={styles.rowWrap}>
          {STATUS_OPTIONS.map((status) => {
            const active = values.readingStatus === status;
            return (
              <TouchableOpacity
                key={status}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.cardBackground,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => setReadingStatus(status)}
              >
                <Text style={{ color: active ? colors.onPrimary : colors.text, fontWeight: '600' }}>
                  {statusLabel(status)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {values.readingStatus === 'completed' && (
          <>
            <Text style={[styles.label, { color: colors.text }]}>{t('finished')} (YYYY-MM-DD)</Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: colors.cardBackground, color: colors.text, borderColor: colors.border },
              ]}
              value={values.finishedOn}
              onChangeText={setFinishedOn}
              onFocus={handleFinishedFocus}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.subText}
            />
          </>
        )}

        {validationCodes.length > 0 && (
          <View style={[styles.errorBox, { backgroundColor: colors.status.abandoned.background, borderColor: colors.border }]}>
            {validationCodes.map((code) => (
              <Text key={code} style={[styles.errorText, { color: colors.status.abandoned.text }]}>
                {code}
              </Text>
            ))}
          </View>
        )}

        {submitErrorKind && (
          <View style={[styles.errorBox, { backgroundColor: colors.status.abandoned.background, borderColor: colors.border }]}>
            <Text style={[styles.errorText, { color: colors.status.abandoned.text }]}>
              {t('errorSaving')} ({submitErrorKind})
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.submitButton, { backgroundColor: colors.primary, opacity: isBusy ? 0.7 : 1 }]}
          onPress={() => void handleSave()}
          disabled={isBusy || (mode === 'edit' && loadStatus !== 'ready')}
        >
          <Text style={[styles.submitText, { color: colors.onPrimary }]}>
            {submitting ? t('saving') : t('save')}
          </Text>
        </TouchableOpacity>

        {mode === 'edit' && (
          <TouchableOpacity
            style={[
              styles.deleteButton,
              {
                backgroundColor: colors.status.abandoned.background,
                borderColor: colors.status.abandoned.text,
                opacity: isBusy ? 0.7 : 1,
              },
            ]}
            onPress={handleDeletePress}
            disabled={isBusy || loadStatus !== 'ready'}
            accessibilityRole="button"
          >
            <Text style={[styles.deleteText, { color: colors.status.abandoned.text }]}>
              {deleting
                ? (t('deleting') !== 'deleting' ? t('deleting') : 'Deleting...')
                : (t('delete') !== 'delete' ? t('delete') : 'Delete')}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollView: { flex: 1 },
  content: { padding: 16, paddingBottom: 160 },
  inlineLoader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  helperText: { fontSize: 13 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  input: { height: 46, borderRadius: 10, paddingHorizontal: 14, borderWidth: 1, fontSize: 15, marginBottom: 14 },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  errorBox: { borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 14, gap: 4 },
  errorText: { fontSize: 13, fontWeight: '500' },
  submitButton: { height: 48, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginTop: 6 },
  submitText: { fontSize: 15, fontWeight: '700' },
  deleteButton: {
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  deleteText: { fontSize: 15, fontWeight: '700' },
});
