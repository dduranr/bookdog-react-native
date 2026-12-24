/**
 * @file src/app/index.tsx
 * @description Capa de Enrutamiento (Expo Router) - Ruta raíz para la pestaña de lecturas.
 * Llamado por: Expo Router.
 * Fin: Renderizar la pantalla `ReadingsListScreen` desde `@/features/readings`.
 */

import { ReadingsListScreen } from '@/features/readings/screens/ReadingsListScreen';

export default function IndexRoute() {
  return <ReadingsListScreen />;
}
