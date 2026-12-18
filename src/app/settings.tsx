/**
 * @file src/app/settings.tsx
 * @description Capa de Enrutamiento (Expo Router) - Ruta para la pestaña de configuración.
 * Llamado por: Expo Router.
 * Fin: Renderizar la pantalla SettingsScreen.
 */

import React from 'react';
import { SettingsScreen } from '../presentation/screens/SettingsScreen';

export default function SettingsRoute() {
  return <SettingsScreen />;
}
