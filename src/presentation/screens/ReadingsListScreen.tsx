/**
 * @file src/presentation/screens/ReadingsListScreen.tsx
 * @description Capa de Presentación - Pantalla para listar y filtrar lecturas desde la API.
 * Llamado por: Expo Router (`src/app/index.tsx`).
 * Fin: Mostrar la lista de lecturas con buscador, filtros y conexión al backend FastAPI.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ReadingRepositoryImpl } from '../../data/repositories/ReadingRepositoryImpl';
import { ReadingRecord, ReadingStatus } from '../../domain/entities/ReadingRecord';
import { ListReadingsUseCase } from '../../domain/use-cases/ListReadingsUseCase';
import { ReadingCard } from '../components/ReadingCard';
import { useLocale } from '../i18n/LocaleContext';
import { useTheme } from '../theme/ThemeContext';

const repository = new ReadingRepositoryImpl();
const listUseCase = new ListReadingsUseCase(repository);

/**
 * Renderiza la pantalla principal de lecturas con búsqueda, filtro por estado y refresco manual.
 *
 * @returns Componente de pantalla para listar lecturas.
 */
export const ReadingsListScreen: React.FC = () => {
  const { colors } = useTheme();
  const { t } = useLocale();

  const [readings, setReadings] = useState<ReadingRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<ReadingStatus | 'all'>('all');

  const statuses = useMemo<{ key: ReadingStatus | 'all'; label: string }[]>(
    () => [
      { key: 'all', label: t('all') },
      { key: 'in_progress', label: t('inProgress') },
      { key: 'completed', label: t('completed') },
      { key: 'abandoned', label: t('abandoned') },
    ],
    [t]
  );

  useEffect(() => {
    let isActive = true;

    const loadReadings = async (): Promise<void> => {
      try {
        const data = await listUseCase.execute({
          status: selectedStatus,
          query: searchQuery,
        });
        if (!isActive) {
          return;
        }
        setError(null);
        setReadings(data);
      } catch {
        if (!isActive) {
          return;
        }
        setError(t('errorLoading'));
      } finally {
        if (isActive) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    void loadReadings();

    return () => {
      isActive = false;
    };
  }, [selectedStatus, searchQuery, t]);

  const handleSearchChange = useCallback((text: string): void => {
    setLoading(true);
    setSearchQuery(text);
  }, []);

  const handleSelectStatus = useCallback((status: ReadingStatus | 'all'): void => {
    setLoading(true);
    setSelectedStatus(status);
  }, []);

  const handleRetry = useCallback((): void => {
    setLoading(true);
    setError(null);
    void listUseCase
      .execute({ status: selectedStatus, query: searchQuery })
      .then((data) => {
        setReadings(data);
      })
      .catch(() => {
        setError(t('errorLoading'));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [selectedStatus, searchQuery, t]);

  const handleRefresh = useCallback((): void => {
    setRefreshing(true);
    void listUseCase
      .execute({ status: selectedStatus, query: searchQuery })
      .then((data) => {
        setError(null);
        setReadings(data);
      })
      .catch(() => {
        setError(t('errorLoading'));
      })
      .finally(() => {
        setRefreshing(false);
      });
  }, [selectedStatus, searchQuery, t]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.searchContainer}>
        <TextInput
          style={[
            styles.searchInput,
            { backgroundColor: colors.cardBackground, color: colors.text, borderColor: colors.border },
          ]}
          placeholder={t('searchPlaceholder')}
          placeholderTextColor={colors.subText}
          value={searchQuery}
          onChangeText={handleSearchChange}
        />
      </View>

      <View style={styles.filtersContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={statuses}
          keyExtractor={(item) => item.key}
          renderItem={({ item }) => {
            const isSelected = selectedStatus === item.key;
            return (
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.cardBackground,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => handleSelectStatus(item.key)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    { color: isSelected ? '#FFFFFF' : colors.text },
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {loading && !refreshing ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.subText }]}>{t('loading')}</Text>
        </View>
      ) : error ? (
        <View style={styles.centerContainer}>
          <Text style={[styles.errorText, { color: colors.text }]}>{error}</Text>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: colors.primary }]}
            onPress={handleRetry}
          >
            <Text style={styles.retryButtonText}>{t('refresh')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={readings}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ReadingCard reading={item} />}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
          }
          ListEmptyComponent={
            <View style={styles.centerContainer}>
              <Text style={[styles.emptyText, { color: colors.subText }]}>{t('noReadings')}</Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  searchContainer: { marginBottom: 10 },
  searchInput: { height: 46, borderRadius: 10, paddingHorizontal: 16, fontSize: 15, borderWidth: 1 },
  filtersContainer: { marginBottom: 12, maxHeight: 40 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginRight: 8, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  filterChipText: { fontSize: 13, fontWeight: '600' },
  listContent: { paddingBottom: 20 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loadingText: { marginTop: 12, fontSize: 14 },
  errorText: { fontSize: 14, textAlign: 'center', marginBottom: 16, lineHeight: 20 },
  retryButton: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  retryButtonText: { color: '#FFFFFF', fontWeight: '600' },
  emptyText: { fontSize: 15 },
});