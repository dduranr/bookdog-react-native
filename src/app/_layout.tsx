/**
 * @file src/app/_layout.tsx
 * @description Capa de Enrutamiento (Expo Router) - Layout raíz de la aplicación BookDog.
 * Llamado por: Expo Router.
 * Fin: Envolver la aplicación en los contextos globales de Tema, Idioma y Tab Navigation nativa.
 */

import React from 'react';
import { Tabs } from 'expo-router';
import { ThemeProvider, useTheme } from '../presentation/theme/ThemeContext';
import { LocaleProvider, useLocale } from '../presentation/i18n/LocaleContext';
import { Ionicons } from '@expo/vector-icons';

function TabLayout() {
  const { colors } = useTheme();
  const { t } = useLocale();

  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.cardBackground,
        },
        headerTintColor: colors.text,
        tabBarStyle: {
          backgroundColor: colors.cardBackground,
          borderTopColor: colors.border,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.subText,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('readings'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="book-outline" size={size} color={typeof color === 'string' ? color : undefined} />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: t('stats'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="bar-chart-outline" size={size} color={typeof color === 'string' ? color : undefined} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t('settings'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="settings-outline" size={size} color={typeof color === 'string' ? color : undefined} />
          ),
        }}
      />
    </Tabs>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <TabLayout />
      </LocaleProvider>
    </ThemeProvider>
  );
}


