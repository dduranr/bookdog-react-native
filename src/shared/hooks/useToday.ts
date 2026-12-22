/**
 * @file src/shared/hooks/useToday.ts
 * @description Capa Transversal - Hook que entrega la fecha de hoy (fecha local del dispositivo, `YYYY-MM-DD`).
 * Llamado por: Los hooks y pantallas de `features/` (y, de forma transitoria, las pantallas de `presentation/`).
 * Fin: Que las reglas de dominio reciban `today` como parámetro y se recalcule cuando la app vuelve al
 * primer plano, sin temporizadores.
 */

import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Convierte una fecha en texto `YYYY-MM-DD` usando la zona horaria local del dispositivo.
 *
 * @param date - Fecha a convertir.
 * @returns La fecha calendario local.
 */
export const toLocalDateString = (date: Date): string => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

/**
 * Devuelve la fecha de hoy y la actualiza cuando la app vuelve al primer plano.
 *
 * @returns La fecha local de hoy en formato `YYYY-MM-DD`.
 */
export const useToday = (): string => {
  const [today, setToday] = useState<string>(() => toLocalDateString(new Date()));

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(toLocalDateString(new Date()));
    });
    return () => subscription.remove();
  }, []);

  return today;
};
