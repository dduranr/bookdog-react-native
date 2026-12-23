/**
 * @file src/presentation/screens/ReadingsListScreen.tsx
 * @description Capa de Presentación - Pantalla para listar y filtrar lecturas.
 * Llamado por: Expo Router (`src/app/index.tsx`).
 * Fin: Mostrar la lista de lecturas con buscador y filtros. Carga la lista UNA vez (y al refrescar), con
 * cancelación, y filtra en memoria con `filterReadings`: buscar o filtrar no genera peticiones.
 * Nota: pantalla transitoria; se migrará a `features/readings` con su hook `useReadings`.
 */

import { listReadingsUseCase } from '@/di/container';
import { ReadingRecord, ReadingStatus } from '@/domain/entities/ReadingRecord';
import { isCancelledError } from '@/domain/errors/RepositoryError';
import { filterReadings } from '@/domain/rules/filterReadings';
import { useToday } from '@/shared/hooks/useToday';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { useLocale } from '../../../shared/i18n/LocaleContext';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { ReadingCard } from '../components/ReadingCard';

/**
 * Renderiza la pantalla principal de lecturas con búsqueda, filtro por estado y refresco manual.
 *
 * @returns Componente de pantalla para listar lecturas.
 */
export const ReadingsListScreen: React.FC = () => {
  const { colors } = useTheme();
  const { t } = useLocale();
  const today = useToday();

  const [readings, setReadings] = useState<ReadingRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [hasError, setHasError] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<ReadingStatus | 'all'>('all');
  const currentLoad = useRef<AbortController | null>(null);

  const statuses = useMemo<{ key: ReadingStatus | 'all'; label: string }[]>(
    () => [
      { key: 'all', label: t('all') },
      { key: 'in_progress', label: t('inProgress') },
      { key: 'completed', label: t('completed') },
      { key: 'paused', label: t('paused') },
      { key: 'abandoned', label: t('abandoned') },
    ],
    [t],
  );

  /**
   * Carga la lista de lecturas. Una carga nueva aborta la anterior; las cancelaciones no son errores.
   *
   * @param mode - `initial` muestra el indicador de carga; `refresh` usa el del gesto de refrescar.
   * @returns Promesa resuelta al terminar la carga.
   */
  const loadReadings = useCallback(async (mode: 'initial' | 'refresh'): Promise<void> => {
    currentLoad.current?.abort();
    const controller = new AbortController();
    currentLoad.current = controller;

    if (mode === 'refresh') setRefreshing(true);
    else setLoading(true);
    setHasError(false);

    try {
      setReadings(await listReadingsUseCase.execute({ signal: controller.signal }));
    } catch (error) {
      if (isCancelledError(error)) return;
      if (__DEV__) console.error('No se pudieron cargar las lecturas:', error);
      setHasError(true);
    } finally {
      if (currentLoad.current === controller) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    currentLoad.current?.abort();
    currentLoad.current = controller;

    const fetchInitial = async (): Promise<void> => {
      try {
        const data = await listReadingsUseCase.execute({ signal: controller.signal });
        if (controller.signal.aborted) return;
        setReadings(data);
        setHasError(false);
      } catch (error) {
        if (isCancelledError(error) || controller.signal.aborted) return;
        if (__DEV__) console.error('No se pudieron cargar las lecturas:', error);
        setHasError(true);
      } finally {
        if (currentLoad.current === controller) {
          setLoading(false);
        }
      }
    };

    void fetchInitial();

    return () => {
      controller.abort();
      if (currentLoad.current === controller) {
        currentLoad.current = null;
      }
    };
  }, []);







  const visibleReadings = useMemo(
    () => filterReadings(readings, { status: selectedStatus, query: searchQuery }, today),
    [readings, selectedStatus, searchQuery, today],
  );

  const handleSearchChange = useCallback((text: string): void => {
    setSearchQuery(text);
  }, []);

  const handleSelectStatus = useCallback((status: ReadingStatus | 'all'): void => {
    setSelectedStatus(status);
  }, []);

  const handleRetry = useCallback((): void => {
    void loadReadings('initial');
  }, [loadReadings]);

  const handleRefresh = useCallback((): void => {
    void loadReadings('refresh');
  }, [loadReadings]);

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
      ) : hasError ? (
        <View style={styles.centerContainer}>
          <Text style={[styles.errorText, { color: colors.text }]}>{t('errorLoading')}</Text>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: colors.primary }]}
            onPress={handleRetry}
          >
            <Text style={styles.retryButtonText}>{t('refresh')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={visibleReadings}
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