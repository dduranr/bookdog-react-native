/**
 * @file src/features/readings/hooks/useReadingForm.ts
 * @description Capa de Presentación (`features/readings`) - Hook del formulario de alta.
 * Llamado por: `ReadingFormScreen`.
 * Fin: Cargar lecturas una vez, gestionar estado del formulario, validar, reiniciar y crear lecturas.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { createReadingUseCase, listReadingsUseCase } from '@/di/container';
import {
  NewReading,
  ReadingFormat,
  ReadingLanguage,
  ReadingRecord,
  ReadingStatus,
} from '@/domain/entities/ReadingRecord';
import { isCancelledError, RepositoryError } from '@/domain/errors/RepositoryError';
import { ReadingValidationError } from '@/domain/errors/ReadingValidationError';
import { ReadingValidationCode } from '@/domain/rules/validateReading';
import { useAuthors, UseAuthorsResult } from './useAuthors';
import { useSimilarReadings, UseSimilarReadingsResult } from './useSimilarReadings';

export type LoadStatus = 'loading' | 'ready' | 'error';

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

export interface UseReadingFormResult {
  values: ReadingFormValues;
  loadStatus: LoadStatus;
  submitting: boolean;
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
}

/**
 * Orquesta la carga inicial cancelable, sugerencias en memoria, reinicio y creación de una lectura.
 *
 * @returns Estado, setters, reinicio y acción de envío del formulario.
 */
export const useReadingForm = (): UseReadingFormResult => {
  const [readings, setReadings] = useState<ReadingRecord[]>([]);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>('loading');
  const [submitting, setSubmitting] = useState<boolean>(false);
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
  }, []);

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
    setValues(createInitialValues());
  }, []);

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

    const payload: NewReading = {
      title: values.title,
      author: values.author,
      format: values.format,
      language: values.language,
      startedOn: values.startedOn.trim(),
      finishedOn: values.readingStatus === 'completed' ? values.finishedOn.trim() || null : null,
      reviewedOn: null,
      readingStatus: values.readingStatus,
    };

    setSubmitting(true);
    try {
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
  }, [authorsState.authors, authorsState.similarAuthors.length, confirmNewAuthor, values]);

  return {
    values,
    loadStatus,
    submitting,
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
  };
};
