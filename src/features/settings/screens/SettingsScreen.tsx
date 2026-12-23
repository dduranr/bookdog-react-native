/**
 * @file src/presentation/screens/SettingsScreen.tsx
 * @description Capa de Presentación - Pantalla de configuración del aplicativo.
 * Llamado por: Expo Router (`src/app/settings.tsx`).
 * Fin: Permitir cambiar idioma, alternar tema y exportar datos a JSON.
 */

import { listReadingsUseCase } from '@/di/container';
import { Ionicons } from '@expo/vector-icons';
import { File, Paths } from 'expo-file-system';
import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocale } from '../../../shared/i18n/LocaleContext';
import { useTheme } from '../../../shared/theme/ThemeContext';

/**
 * Renderiza la pantalla de configuración para idioma, tema visual y exportación de respaldo JSON.
 *
 * @returns Componente de pantalla de configuración.
 */
export const SettingsScreen: React.FC = () => {
  const { colors, themeMode, toggleTheme } = useTheme();
  const { locale, setLocale, t } = useLocale();
  const [exporting, setExporting] = useState<boolean>(false);

  /**
   * Exporta todas las lecturas actuales a un archivo JSON en almacenamiento local.
   *
   * @returns Promesa resuelta al finalizar la exportación.
   */
  const handleExportJson = useCallback(async (): Promise<void> => {
    try {
      setExporting(true);
      const readings = await listReadingsUseCase.execute();
      const jsonString = JSON.stringify(readings, null, 2);

      const fileName = `bookdog_backup_${new Date().toISOString().slice(0, 10)}.json`;
      const targetDirectory = Paths.document ?? Paths.cache;
      const backupFile = new File(targetDirectory, fileName);

      backupFile.create({ intermediates: true, overwrite: true });
      backupFile.write(jsonString);

      Alert.alert(t('exportSuccess'), backupFile.uri);
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert(t('exportError'), 'No se pudo generar el archivo JSON.');
    } finally {
      setExporting(false);
    }
  }, [t]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.headerTitle, { color: colors.text }]}>{t('settings')}</Text>

      {/* Sección Idioma */}
      <View
        style={[
          styles.section,
          { backgroundColor: colors.cardBackground, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('language')}</Text>
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[
              styles.optionButton,
              {
                backgroundColor: locale === 'es' ? colors.primary : colors.background,
                borderColor: colors.border,
              },
            ]}
            onPress={() => setLocale('es')}
          >
            <Text style={[styles.optionText, { color: locale === 'es' ? '#FFFFFF' : colors.text }]}>
              {t('spanish')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.optionButton,
              {
                backgroundColor: locale === 'en' ? colors.primary : colors.background,
                borderColor: colors.border,
              },
            ]}
            onPress={() => setLocale('en')}
          >
            <Text style={[styles.optionText, { color: locale === 'en' ? '#FFFFFF' : colors.text }]}>
              {t('english')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Sección Tema */}
      <View
        style={[
          styles.section,
          { backgroundColor: colors.cardBackground, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('theme')}</Text>
        <TouchableOpacity
          style={[styles.fullButton, { backgroundColor: colors.primary }]}
          onPress={toggleTheme}
        >
          {
            themeMode==='light' ? (
              <View style={styles.exportButtonContent}>
                <Ionicons name="moon" size={18} color="#ffffff" />
                <Text style={styles.fullButtonText}>
                  {t('darkTheme')}
                </Text>
              </View>
            ) : (
              <View style={styles.exportButtonContent}>
                <Ionicons name="sunny" size={18} color="#ffffff" />
                <Text style={styles.fullButtonText}>
                  {t('lightTheme')}
                </Text>
              </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Sección Respaldo / Exportación */}
      <View
        style={[
          styles.section,
          { backgroundColor: colors.cardBackground, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Respaldo</Text>
        <TouchableOpacity
          style={[
            styles.fullButton,
            { backgroundColor: '#03543F' },
            exporting && { opacity: 0.6 },
          ]}
          onPress={() => {
            void handleExportJson();
          }}
          disabled={exporting}
        >
          {exporting ? (
            <Text style={styles.fullButtonText}>{t('exporting')}</Text>
          ) : (
            <View style={styles.exportButtonContent}>
              <Ionicons name="share-social" size={18} color="#FFFFFF" />
              <Text style={styles.fullButtonText}>{t('shareJson')}</Text>
            </View>
          )}
        </TouchableOpacity>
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
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 16,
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
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  optionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  optionText: {
    fontWeight: '600',
    fontSize: 14,
  },
  fullButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  fullButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 15,
  },
  exportButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});