/**
 * @file src/features/home/screens/HomeScreen.tsx
 * @description Capa de Presentación - Pantalla de inicio de BookDog.
 * Llamado por: `src/app/index.tsx`.
 * Fin: Mostrar una base temática y localizada para el dashboard principal.
 */

import { useLocale } from '@/shared/i18n/LocaleContext';
import { useTheme } from '@/shared/theme/ThemeContext';
import { StyleSheet, Text, View } from 'react-native';

export default function HomeScreen() {
  const { colors } = useTheme();
  const { t } = useLocale();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>{t('appName')}</Text>
      <Text style={[styles.subtitle, { color: colors.subText }]}>{t('readings')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
  },
});