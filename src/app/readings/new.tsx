/**
 * @file src/app/form.tsx
 * @description Capa de Enrutamiento (Expo Router) - Ruta para crear lecturas.
 * Llamado por: Expo Router.
 * Fin: Renderizar `ReadingFormScreen`.
 */

import { ReadingFormScreen } from '@/features/readings/screens/ReadingFormScreen';

export default function NewReadingRoute() {
  return <ReadingFormScreen />;
}
