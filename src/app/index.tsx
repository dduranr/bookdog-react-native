/**
 * @file src/app/index.tsx
 * @description Capa de Enrutamiento (Expo Router) - Ruta raíz para la pestaña de inicio.
 * Llamado por: Expo Router.
 * Fin: Renderizar la pantalla `HomeScreen` desde `@/features/home`.
 */

import HomeScreen from '@/features/home/screens/HomeScreen';

export default function IndexRoute() {
  return <HomeScreen />;
}
