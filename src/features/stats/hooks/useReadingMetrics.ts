/**
 * @file src/features/stats/hooks/useReadingMetrics.ts
 * @description Capa de Presentación (`features/stats`) - Hook para cargar lecturas y calcular métricas.
 * Llamado por: `StatsScreen`.
 * Fin: Consultar lecturas con cancelación segura, refrescar al enfocar la pestaña y derivar `ReadingMetrics`
 * mediante `computeReadingMetricsUseCase` (ensamblado en `src/di/container.ts`).
 */

import { computeReadingMetricsUseCase, listReadingsUseCase } from '@/di/container';
import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { isCancelledError } from '@/domain/errors/RepositoryError';
import { ReadingMetrics } from '@/domain/use-cases/ComputeReadingMetricsUseCase';
import { useToday } from '@/shared/hooks/useToday';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export interface UseReadingMetricsResult {
  metrics: ReadingMetrics;
  loading: boolean;
  refreshing: boolean;
  hasError: boolean;
  reload: () => void;
}

const EMPTY_METRICS: ReadingMetrics = {
  total: 0,
  byEffectiveStatus: [],
  byFormat: [],
  byLanguage: [],
  abandonmentAlerts: { warnCount: 0, autoAbandonedCount: 0 },
  byYear: [],
  topAuthors: [],
};

/**
 * Carga las lecturas desde el caso de uso `listReadingsUseCase` (actualmente vía API FastAPI,
 * sin consultar SQLite local todavía) y deriva las métricas agregadas para `today`.
 *
 * **De dónde sale `readings` y cuándo se hace la petición a BD:**
 * - `readings` vive en un `useState<ReadingRecord[]>([])` dentro de este hook.
 * - La petición se dispara con `listReadingsUseCase.execute({ signal })` en tres momentos:
 *   1. Al montar el hook (`useEffect`), que realiza la carga inicial.
 *   2. Al volver a enfocar la pantalla (`useFocusEffect`), omitiendo el primer foco para no duplicar la carga inicial.
 *   3. Cuando el usuario hace pull-to-refresh o pulsa reintentar tras un error (`reload`).
 *
 * **Cómo se conecta con `ComputeReadingMetricsUseCase`:**
 * - `ComputeReadingMetricsUseCase` no recibe `readings` en su constructor (se instancia vacío en `src/di/container.ts`).
 * - Los registros se pasan al ejecutar `computeReadingMetricsUseCase.execute(readings, today)` dentro de `useMemo`.
 * - Mientras la carga inicial está en curso (`loading` es `true` y `readings` está vacío), `useMemo` devuelve
 *   `EMPTY_METRICS` para evitar calcular sobre un arreglo vacío a medias.
 * - Cuando llega `data` y se actualiza el estado con `setReadings(data)`, React re-renderiza el hook,
 *   `useMemo` detecta que cambió `readings` (o `today`), recalcula las métricas y `StatsScreen` pinta
 *   KPIs, barras y tablas.
 *
 * **Qué es `signal`:**
 * - `signal` es una instancia de `AbortSignal` creada por el `AbortController` nativo de JavaScript (`controller.signal`).
 * - Actúa como un "avisador" de cancelación: si el componente se desmonta o se inicia una petición nueva antes de que
 *   termine la anterior, llamamos a `controller.abort()` y esa `signal` notifica a la petición en vuelo (`fetch`) para
 *   que se cancele y no sobrescriba el estado con datos viejos.
 * - Se llama específicamente `signal` (y no `cancel` o `token`) porque es el nombre estándar de la plataforma web /
 *   JavaScript que espera `fetch(url, { signal })` en `RequestInit`. Mantener el mismo nombre en `listReadingsUseCase`
 *   permite propagarla limpiamente a través de las capas (`useReadingMetrics` -> `ListReadingsUseCase` ->
 *   `ReadingRepositoryImpl` -> `ApiReadingDataSource` -> `httpClient` -> `fetch`) sin traducir ni renombrar contratos.
 *
 * @returns Estado de carga, error, métricas calculadas y función `reload` para reintentar o refrescar.
 */
export const useReadingMetrics = (): UseReadingMetricsResult => {
  const today = useToday();
  const [readings, setReadings] = useState<ReadingRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [hasError, setHasError] = useState<boolean>(false);
  const currentLoad = useRef<AbortController | null>(null);
  const hasMountedOnce = useRef<boolean>(false);

  const load = useCallback(async (mode: 'initial' | 'refresh'): Promise<void> => {
    currentLoad.current?.abort();
    const controller = new AbortController();
    currentLoad.current = controller;

    if (mode === 'refresh') setRefreshing(true);
    else setLoading(true);
    setHasError(false);

    try {
      const data = await listReadingsUseCase.execute({ signal: controller.signal });
      if (controller.signal.aborted) return;
      setReadings(data);
    } catch (error) {
      if (isCancelledError(error) || controller.signal.aborted) return;
      if (__DEV__) console.error('No se pudieron cargar las métricas:', error);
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
        if (__DEV__) console.error('No se pudieron cargar las métricas:', error);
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
      void load('refresh');
    }, [load]),
  );

  const metrics = useMemo<ReadingMetrics>(() => {
    if (readings.length === 0 && loading) return EMPTY_METRICS;
    return computeReadingMetricsUseCase.execute(readings, today);
  }, [readings, loading, today]);

  const reload = useCallback((): void => {
    void load('initial');
  }, [load]);

  return { metrics, loading, refreshing, hasError, reload };
};