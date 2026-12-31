/**
 * @file src/features/settings/screens/SettingsScreen.tsx
 * @description Capa de Presentación (`features/settings`) - Pantalla de configuración del aplicativo.
 * Llamado por: Expo Router (`src/app/settings.tsx`).
 * Fin: Gestionar idioma, tema visual y respaldo local JSON (exportar e importar).
 */

import { exportReadingsJsonUseCase, importReadingsJsonUseCase } from '@/di/container';
import { useLocale } from '@/shared/i18n/LocaleContext';
import { useTheme } from '@/shared/theme/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

/**
 * Renderiza la pantalla de configuración para idioma, tema visual y respaldo JSON.
 *
 * @returns Componente de pantalla de configuración.
 */
export const SettingsScreen: React.FC = () => {
  const { colors, themeMode, toggleTheme } = useTheme();
  const { locale, setLocale, t } = useLocale();
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

  const handleExport = async (): Promise<void> => {
    if (exporting || importing) return;
    setExporting(true);
    try {
      const count = await exportReadingsJsonUseCase.execute();
      Alert.alert(
        locale === 'es' ? 'Respaldo exportado' : 'Backup exported',
        locale === 'es'
          ? `Se prepararon ${count} lecturas para compartir.`
          : `Prepared ${count} readings to share.`,
      );
    } catch {
      Alert.alert(
        locale === 'es' ? 'Error al exportar' : 'Export failed',
        t('exportError'),
      );
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async (): Promise<void> => {
    if (exporting || importing) return;
    setImporting(true);
    try {
      const result = await importReadingsJsonUseCase.execute();
      if (!result) return;
      Alert.alert(
        locale === 'es' ? 'Respaldo importado' : 'Backup imported',
        locale === 'es'
          ? `Importadas: ${result.imported}\nOmitidas (duplicadas): ${result.skipped}\nInválidas: ${result.invalid}`
          : `Imported: ${result.imported}\nSkipped (duplicates): ${result.skipped}\nInvalid: ${result.invalid}`,
      );
    }
    catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      console.error('[SettingsScreen] handleImport error:', err);
      Alert.alert(
        locale === 'es' ? 'Error al importar' : 'Import failed',
        detail,
      );
    }


/**    catch {
      Alert.alert(
        locale === 'es' ? 'Error al importar' : 'Import failed',
        locale === 'es'
          ? 'No se pudo importar el archivo JSON de respaldo.'
          : 'Could not import the JSON backup file.',
      );
    }
*/ 

    finally {
      setImporting(false);
    }


  };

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
          <View style={styles.exportButtonContent}>
            <Ionicons
              name={themeMode === 'light' ? 'moon' : 'sunny'}
              size={18}
              color="#FFFFFF"
            />
            <Text style={styles.fullButtonText}>
              {themeMode === 'light' ? t('darkTheme') : t('lightTheme')}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Sección Respaldo JSON */}
      <View
        style={[
          styles.section,
          { backgroundColor: colors.cardBackground, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {locale === 'es' ? 'Respaldo local (JSON)' : 'Local backup (JSON)'}
        </Text>

        <TouchableOpacity
          style={[
            styles.fullButton,
            { backgroundColor: '#03543F', opacity: exporting ? 0.7 : 1, marginBottom: 10 },
          ]}
          onPress={() => void handleExport()}
          disabled={exporting || importing}
        >
          <View style={styles.exportButtonContent}>
            {exporting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="share-outline" size={18} color="#FFFFFF" />
            )}
            <Text style={styles.fullButtonText}>
              {exporting ? t('exporting') : t('exportJson')}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.outlineButton,
            { borderColor: colors.primary, opacity: importing ? 0.7 : 1 },
          ]}
          onPress={() => void handleImport()}
          disabled={exporting || importing}
        >
          <View style={styles.exportButtonContent}>
            {importing ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Ionicons name="download-outline" size={18} color={colors.primary} />
            )}
            <Text style={[styles.outlineButtonText, { color: colors.primary }]}>
              {locale === 'es' ? 'Importar respaldo (JSON)' : 'Import backup (JSON)'}
            </Text>
          </View>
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
  outlineButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
  },
  outlineButtonText: {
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