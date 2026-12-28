/**
 * @file src/shared/components/ToastBanner.tsx
 * @description Capa Compartida (`shared/components`) - Vista/presentación de notificaciones toast.
 * Llamado por: `ReadingsListScreen` y otras pantallas de presentación.
 * Fin: Renderizar y animar en pantalla los avisos efímeros emitidos por `toastBus` sin bloquear la UI.
 *
 * Qué hace y para qué sirve:
 * - Se suscribe a `toastBus` y consume cualquier notificación pendiente emitida justo antes de navegar.
 * - Controla la animación de entrada/salida (`Animated.Value`) y el temporizador de autocierre.
 * - Aplica colores del tema (`useTheme`) e íconos según el tono del mensaje.
 *
 * Diferencia respecto de `src/shared/ui/toastBus.ts`:
 * - `toastBus.ts` es el canal/bus desacoplado en memoria (sin React ni UI) que almacena la cola
 *   pendiente y notifica a los suscriptores.
 * - `ToastBanner.tsx` es la capa visual/React que consume ese canal y dibuja el banner animado.
 */

import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/shared/theme/ThemeContext';
import { ToastPayload, toastBus } from '@/shared/ui/toastBus';

/**
 * Renderiza un toast flotante suscrito a `toastBus`, incluyendo avisos emitidos justo antes de volver.
 *
 * @returns Componente de notificación temporal.
 */
export const ToastBanner: React.FC = () => {
  const { colors } = useTheme();
  const [toast, setToast] = useState<ToastPayload | null>(null);
  const [opacity] = useState<Animated.Value>(() => new Animated.Value(0));
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const present = (payload: ToastPayload): void => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setToast(payload);
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();

      timerRef.current = setTimeout(() => {
        Animated.timing(opacity, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (finished) {
            setToast(null);
          }
        });
      }, payload.durationMs ?? 2800);
    };

    const pending = toastBus.consumePending();
    if (pending) {
      present(pending);
    }

    const unsubscribe = toastBus.subscribe((payload) => {
      toastBus.consumePending();
      present(payload);
    });

    return () => {
      unsubscribe();
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [opacity]);

  if (!toast) return null;

  const iconName =
    toast.tone === 'success'
      ? 'checkmark-circle'
      : toast.tone === 'warning'
        ? 'warning'
        : 'information-circle';

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.banner,
        {
          backgroundColor: colors.cardBackground,
          borderColor: colors.primary,
          opacity,
        },
      ]}
    >
      <Ionicons name={iconName} size={20} color={colors.primary} />
      <Text style={[styles.message, { color: colors.text }]} numberOfLines={2}>
        {toast.message}
      </Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 92,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  message: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
});
