/**
 * @file src/features/readings/hooks/useReadingForm.ts
 * @description Capa de Presentación (`features/readings`) - Hook compartido para alta, edición y eliminación de lecturas.
 * Llamado por: `ReadingFormScreen`.
 * Fin: Cargar lecturas, precargar el registro en modo edición, gestionar estado, validar, reiniciar, guardar y eliminar.
 */

import {
  createReadingUseCase,
  deleteReadingUseCase,
  listReadingsUseCase,
  updateReadingUseCase,
} from '@/di/container';
import type { ReadingFormat } from '@/domain/constants/readingFormats';
import type { ReadingLanguage } from '@/domain/constants/readingLanguages';
import type { ReadingStatus } from '@/domain/constants/readingStatuses';
import {
  NewReading,
  ReadingRecord,
  ReadingUpdate,
} from '@/domain/entities/ReadingRecord';
import { useCallback, useEffect, useRef, useState } from 'react';

import { ReadingValidationError } from '@/domain/errors/ReadingValidationError';
import { isCancelledError, RepositoryError } from '@/domain/errors/RepositoryError';
import { ReadingValidationCode } from '@/domain/rules/validateReading';
import { useAuthors, UseAuthorsResult } from './useAuthors';
import { useSimilarReadings, UseSimilarReadingsResult } from './useSimilarReadings';

export type ReadingFormMode = 'create' | 'edit';
export type LoadStatus = 'loading' | 'ready' | 'error';

export interface UseReadingFormOptions {
  mode: ReadingFormMode;
  readingId?: string;
}

export interface ReadingFormValues {
  title: string;
  author: string;
  format: ReadingFormat;
  language: ReadingLanguage;
  startedOn: string;
  finishedOn: string;
  readingStatus: ReadingStatus;
}

const getLocalTodayIso = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const createInitialValues = (): ReadingFormValues => ({
  title: '',
  author: '',
  format: 1,
  language: 'en',
  startedOn: getLocalTodayIso(),
  finishedOn: '',
  readingStatus: 'in_progress',
});

const valuesFromRecord = (record: ReadingRecord): ReadingFormValues => ({
  title: record.title,
  author: record.author,
  format: record.format,
  language: record.language,
  startedOn: record.startedOn,
  finishedOn: record.finishedOn ?? '',
  readingStatus: record.readingStatus,
});

export interface UseReadingFormResult {
  values: ReadingFormValues;
  loadStatus: LoadStatus;
  submitting: boolean;
  deleting: boolean;
  validationCodes: ReadingValidationCode[];
  submitErrorKind: RepositoryError['kind'] | null;
  confirmNewAuthor: boolean;
  authorsState: UseAuthorsResult;
  similarState: UseSimilarReadingsResult;
  setTitle: (value: string) => void;
  setAuthor: (value: string) => void;
  setFormat: (value: ReadingFormat) => void;
  setLanguage: (value: ReadingLanguage) => void;
  setStartedOn: (value: string) => void;
  setFinishedOn: (value: string) => void;
  setReadingStatus: (value: ReadingStatus) => void;
  setConfirmNewAuthor: (confirmed: boolean) => void;
  applySuggestedTitle: (title: string) => void;
  resetForm: () => void;
  submit: () => Promise<ReadingRecord | null>;
  remove: () => Promise<boolean>;
}

/**
 * Orquesta la carga inicial cancelable, precarga en modo edición, sugerencias, guardado y eliminación.
 *
 * @param options - Modo (`create` | `edit`) y, en edición, `readingId`.
 * @returns Estado, setters, reinicio, envío y eliminación del registro.
 */
export const useReadingForm = ({ mode, readingId }: UseReadingFormOptions): UseReadingFormResult => {
  const [readings, setReadings] = useState<ReadingRecord[]>([]);
  const [editingRecord, setEditingRecord] = useState<ReadingRecord | null>(null);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>('loading');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [deleting, setDeleting] = useState<boolean>(false);
  const [validationCodes, setValidationCodes] = useState<ReadingValidationCode[]>([]);
  const [submitErrorKind, setSubmitErrorKind] = useState<RepositoryError['kind'] | null>(null);
  const [confirmNewAuthor, setConfirmNewAuthor] = useState<boolean>(false);
  const [values, setValues] = useState<ReadingFormValues>(() => createInitialValues());

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;

    const loadOnce = async (): Promise<void> => {
      try {
        const data = await listReadingsUseCase.execute({ signal: controller.signal });
        if (controller.signal.aborted) return;
        setReadings(data);
        setValidationCodes([]);
        setSubmitErrorKind(null);
        setConfirmNewAuthor(false);

        if (mode === 'edit') {
          const target = data.find((item) => item.id === readingId) ?? null;
          if (!target) {
            setEditingRecord(null);
            setLoadStatus('error');
            return;
          }
          setEditingRecord(target);
          setValues(valuesFromRecord(target));
        } else {
          setEditingRecord(null);
          setValues(createInitialValues());
        }
        setLoadStatus('ready');
      } catch (error) {
        if (isCancelledError(error) || controller.signal.aborted) return;
        setLoadStatus('error');
      }
    };

    void loadOnce();

    return () => {
      controller.abort();
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    };
  }, [mode, readingId]);

  const authorsState = useAuthors(readings, values.author);
  const similarState = useSimilarReadings(readings, values.author, values.title, values.startedOn);

  const setTitle = useCallback((title: string): void => {
    setValidationCodes([]);
    setSubmitErrorKind(null);
    setValues((prev) => ({ ...prev, title }));
  }, []);

  const setAuthor = useCallback((author: string): void => {
    setValidationCodes([]);
    setSubmitErrorKind(null);
    setConfirmNewAuthor(false);
    setValues((prev) => ({ ...prev, author }));
  }, []);

  const setFormat = useCallback((format: ReadingFormat): void => {
    setValues((prev) => ({ ...prev, format }));
  }, []);

  const setLanguage = useCallback((language: ReadingLanguage): void => {
    setValues((prev) => ({ ...prev, language }));
  }, []);

  const setStartedOn = useCallback((startedOn: string): void => {
    setValidationCodes([]);
    setValues((prev) => ({ ...prev, startedOn }));
  }, []);

  const setFinishedOn = useCallback((finishedOn: string): void => {
    setValidationCodes([]);
    setValues((prev) => ({ ...prev, finishedOn }));
  }, []);

  const setReadingStatus = useCallback((readingStatus: ReadingStatus): void => {
    setValidationCodes([]);
    setValues((prev) => ({
      ...prev,
      readingStatus,
      finishedOn: readingStatus === 'completed' ? prev.finishedOn : '',
    }));
  }, []);

  const applySuggestedTitle = useCallback((title: string): void => {
    setValidationCodes([]);
    setValues((prev) => ({ ...prev, title }));
  }, []);

  const resetForm = useCallback((): void => {
    setValidationCodes([]);
    setSubmitErrorKind(null);
    setConfirmNewAuthor(false);
    if (mode === 'edit' && editingRecord) {
      setValues(valuesFromRecord(editingRecord));
    } else {
      setValues(createInitialValues());
    }
  }, [editingRecord, mode]);

  const submit = useCallback(async (): Promise<ReadingRecord | null> => {
    setValidationCodes([]);
    setSubmitErrorKind(null);

    const trimmedAuthor = values.author.trim();
    const exactMatchExists = authorsState.authors.some(
      (item) => item.name.toLowerCase() === trimmedAuthor.toLowerCase(),
    );

    if (trimmedAuthor && !exactMatchExists && authorsState.similarAuthors.length > 0 && !confirmNewAuthor) {
      return null;
    }

    const finishedOnValue = values.readingStatus === 'completed' ? values.finishedOn.trim() || null : null;

    setSubmitting(true);
    try {
      if (mode === 'edit') {
        if (!readingId) {
          setSubmitErrorKind('not_found');
          return null;
        }
        const patch: ReadingUpdate = {
          title: values.title,
          author: values.author,
          format: values.format,
          language: values.language,
          startedOn: values.startedOn.trim(),
          finishedOn: finishedOnValue,
          readingStatus: values.readingStatus,
        };
        const updated = await updateReadingUseCase.execute(readingId, patch);
        setEditingRecord(updated);
        setReadings((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        return updated;
      }

      const payload: NewReading = {
        title: values.title,
        author: values.author,
        format: values.format,
        language: values.language,
        startedOn: values.startedOn.trim(),
        finishedOn: finishedOnValue,
        reviewedOn: null,
        readingStatus: values.readingStatus,
      };
      const created = await createReadingUseCase.execute(payload);
      setReadings((prev) => [created, ...prev]);
      return created;
    } catch (error) {
      if (error instanceof ReadingValidationError) {
        setValidationCodes(error.issues);
      } else if (error instanceof RepositoryError) {
        setSubmitErrorKind(error.kind);
      } else {
        setSubmitErrorKind('server');
      }
      return null;
    } finally {
      setSubmitting(false);
    }
  }, [
    authorsState.authors,
    authorsState.similarAuthors.length,
    confirmNewAuthor,
    mode,
    readingId,
    values,
  ]);

  const remove = useCallback(async (): Promise<boolean> => {
    setValidationCodes([]);
    setSubmitErrorKind(null);

    if (mode !== 'edit' || !readingId) {
      setSubmitErrorKind('not_found');
      return false;
    }

    setDeleting(true);
    try {
      await deleteReadingUseCase.execute(readingId);
      setEditingRecord(null);
      setReadings((prev) => prev.filter((item) => item.id !== readingId));
      return true;
    } catch (error) {
      if (error instanceof RepositoryError) {
        setSubmitErrorKind(error.kind);
      } else {
        setSubmitErrorKind('server');
      }
      return false;
    } finally {
      setDeleting(false);
    }
  }, [mode, readingId]);

  return {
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
  };
};
