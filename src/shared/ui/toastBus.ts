/**
 * @file src/shared/ui/toastBus.ts
 * @description Capa Compartida (`shared/ui`) - Bus/canal ligero de notificaciones efímeras (toast).
 * Llamado por: Pantallas o hooks emisores (`ReadingFormScreen`) y consumidores visuales (`ToastBanner`).
 * Fin: Transportar y retener temporalmente un aviso entre transiciones de pantalla sin acoplarse a React ni al DOM/UI.
 *
 * Qué hace y para qué sirve:
 * - Expone `show()`, `consumePending()` y `subscribe()` como mecanismo pub/sub en memoria.
 * - Guarda el último aviso (`pendingToast`) para que un mensaje emitido justo antes de `router.back()`
 *   no se pierda si la pantalla destino aún no terminó de montar o suscribirse.
 *
 * Diferencia respecto de `src/shared/components/ToastBanner.tsx`:
 * - `toastBus.ts` es el transporte y buffer de estado efímero (cero JSX, cero animaciones, cero temas).
 * - `ToastBanner.tsx` es el componente visual de React Native que se suscribe a este bus, consume
 *   la cola pendiente y renderiza/anima el banner en pantalla.
 */

export type ToastTone = 'success' | 'info' | 'warning';

export interface ToastPayload {
  id: number;
  message: string;
  tone: ToastTone;
  durationMs?: number;
}

type ToastListener = (payload: ToastPayload) => void;

let nextId = 1;
let pendingToast: ToastPayload | null = null;
const listeners = new Set<ToastListener>();

export const toastBus = {
  show(message: string, tone: ToastTone = 'success', durationMs = 4000): void {
    const payload: ToastPayload = {
      id: nextId++,
      message,
      tone,
      durationMs,
    };
    pendingToast = payload;
    listeners.forEach((listener) => listener(payload));
  },

  consumePending(): ToastPayload | null {
    const current = pendingToast;
    pendingToast = null;
    return current;
  },

  subscribe(listener: ToastListener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
