/**
 * @file src/app/readings/[id]/edit.tsx
 * @description Capa de Enrutamiento (Expo Router) - Ruta para editar una lectura existente.
 * Llamado por: Expo Router.
 * Fin: Renderizar `ReadingFormScreen` en modo `edit` con el `id` de la ruta.
 */

import { useLocalSearchParams } from 'expo-router';
import { ReadingFormScreen } from '@/features/readings/screens/ReadingFormScreen';

export default function EditReadingRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const readingId = Array.isArray(id) ? id[0] : id;

  return <ReadingFormScreen mode="edit" readingId={readingId} />;
}
