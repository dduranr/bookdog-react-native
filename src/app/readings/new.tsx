/**
 * @file src/app/readings/new.tsx
 * @description Capa de Enrutamiento (Expo Router) - Ruta para crear nuevas lecturas.
 * Llamado por: Expo Router.
 * Fin: Renderizar `ReadingFormScreen` en modo `create`.
 */

import { ReadingFormScreen } from '@/features/readings/screens/ReadingFormScreen';

export default function NewReadingRoute() {
  return <ReadingFormScreen mode="create" />;
}
