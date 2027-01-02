/**
 * @file src/app/readings/index.tsx
 * @description Capa de Enrutamiento (Expo Router) - Ruta para la pestaña de lecturas.
 * Llamado por: Expo Router.
 * Fin: Renderizar la pantalla `ReadingsListScreen` desde `@/features/readings`.
 */

import { ReadingsListScreen } from '@/features/readings/screens/ReadingsListScreen';

export default function ReadingsIndexRoute() {
  return <ReadingsListScreen />;
}
