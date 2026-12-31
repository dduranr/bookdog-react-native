/**
 * @file src/features/readings/screens/ReadingsListScreen.tsx
 * @description Capa de Presentación (`features/readings`) - Pantalla de listado y filtros.
 * Llamado por: `src/app/index.tsx`.
 * Fin: Cargar lecturas, filtrar, navegar a alta/edición y mostrar toast.
 */

import { listReadingsUseCase } from '@/di/container';
import type { ReadingStatus } from '@/domain/constants/readingStatuses';
import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { isCancelledError } from '@/domain/errors/RepositoryError';
import { filterReadings } from '@/domain/rules/filterReadings';
import { ReadingCard } from '@/features/readings/components/ReadingCard';
import { ToastBanner } from '@/shared/components/ToastBanner';
import { useToday } from '@/shared/hooks/useToday';
import { useLocale } from '@/shared/i18n/LocaleContext';
import { useTheme } from '@/shared/theme/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

/**
 * Renderiza la pantalla principal de lecturas con búsqueda, filtro por estado efectivo y navegación a alta/edición.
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
  const hasMountedOnce = useRef<boolean>(false);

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

  useFocusEffect(
    useCallback(() => {
      if (!hasMountedOnce.current) {
        hasMountedOnce.current = true;
        return;
      }
      void loadReadings('refresh');
    }, [loadReadings]),
  );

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

  const handleEditReading = useCallback((reading: ReadingRecord): void => {
    router.push({
      pathname: '/readings/[id]/edit',
      params: { id: reading.id },
    });
  }, []);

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
                    { color: isSelected ? colors.onPrimary : colors.text },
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
            <Text style={[styles.retryButtonText, { color: colors.onPrimary }]}>{t('refresh')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={visibleReadings}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ReadingCard reading={item} today={today} onPress={handleEditReading} />
          )}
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

      <ToastBanner />

      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.primary }]}
        onPress={() => router.push('/readings/new')}
        accessibilityRole="button"
        accessibilityLabel={t('createNewReading')}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={28} color={colors.onPrimary} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    width: '100%',
    ...(Platform.OS === 'web'
      ? {
          maxWidth: '90%',
          alignSelf: 'center',
        }
      : {}),
  },
  searchContainer: { marginBottom: 10 },
  searchInput: { height: 46, borderRadius: 10, paddingHorizontal: 16, fontSize: 15, borderWidth: 1 },
  filtersContainer: { marginBottom: 12, maxHeight: 40 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginRight: 8, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  filterChipText: { fontSize: 13, fontWeight: '600' },
  listContent: { paddingBottom: 96 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loadingText: { marginTop: 12, fontSize: 14 },
  errorText: { fontSize: 14, textAlign: 'center', marginBottom: 16, lineHeight: 20 },
  retryButton: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  retryButtonText: { fontWeight: '600' },
  emptyText: { fontSize: 15 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
});
