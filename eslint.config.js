// https://docs.expo.dev/guides/using-eslint/
//
// Además de la configuración de Expo, este archivo hace cumplir las fronteras de
// Clean Architecture descritas en plan.md (secciones 3.2 y 3.3).
// Cada archivo de src/ pertenece a un solo bloque: ESLint no combina varias
// entradas de `no-restricted-imports` sobre los mismos archivos (la última pisa
// a las anteriores), por eso las reglas se reparten por carpeta sin solaparse.



const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

/** Funcionalidades de src/features/. Al crear una nueva, agregarla aquí. */
const FEATURES = ['readings', 'stats', 'settings', 'import-export', 'sync'];

/**
 * Patrones de una carpeta de primer nivel. Cubren el alias (`@/data/x`) y las
 * rutas relativas (`../../data/x`), tanto con subruta como sin ella.
 */
const layer = (name) => [`**/${name}`, `**/${name}/**`];

/** Librerías de infraestructura: la interfaz no las usa directamente (van en data/ o di/). */
const INFRASTRUCTURE = [
  'expo-sqlite',
  'expo-file-system',
  'expo-secure-store',
  'expo-document-picker',
  'expo-sharing',
  'expo-crypto',
  '@react-native-async-storage/*',
];

/** Acceso directo a datos e infraestructura, prohibido para la interfaz. */
const DATA_ACCESS = [...layer('data'), ...INFRASTRUCTURE];

/** Construye un bloque con la regla `no-restricted-imports` para unos archivos. */
const restrict = (files, options) => ({
  files,
  rules: { 'no-restricted-imports': ['error', options] },
});

/** Una regla por funcionalidad: sin datos y sin importar otras funcionalidades. */
const featureRules = FEATURES.map((name) => {
  const otherNames = FEATURES.filter((other) => other !== name);
  const otherFeatures = otherNames.flatMap((other) => [`**/features/${other}`, `**/features/${other}/**`]);

  return restrict([`src/features/${name}/**/*.{ts,tsx}`], {
    patterns: [
      {
        group: DATA_ACCESS,
        message: 'La interfaz accede a datos e infraestructura solo mediante casos de uso (@/di).',
      },
      {
        group: otherFeatures,
        message: 'Las funcionalidades no se importan entre sí: se enlazan por ruta.',
      },
      // Importaciones relativas hacia otra funcionalidad (`../../stats/...`), que el patrón anterior no ve.
      ...otherNames.map((other) => ({
        regex: `^(\\.\\./)+${other}(/|$)`,
        message: 'Las funcionalidades no se importan entre sí: se enlazan por ruta.',
      })),
    ],
  });
});

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },

  // domain/: núcleo puro. Sin React, Expo, librerías nativas ni otras capas.
  restrict(['src/domain/**/*.{ts,tsx}'], {
    paths: [
      { name: 'react', message: 'El dominio debe ser puro (sin React).' },
      { name: 'react-native', message: 'El dominio debe ser puro (sin React Native).' },
    ],
    patterns: [
      {
        group: [
          'expo',
          'expo-*',
          '@expo/*',
          '@react-native*/*',
          ...layer('data'),
          ...layer('features'),
          ...layer('shared'),
          ...layer('di'),
        ],
        message: 'El dominio no importa Expo, librerías nativas, datos, interfaz ni el contenedor.',
      },
    ],
  }),

  // data/: implementa los contratos del dominio. No conoce la interfaz ni el contenedor.
  restrict(['src/data/**/*.{ts,tsx}'], {
    patterns: [
      {
        group: [...layer('features'), ...layer('shared'), ...layer('di')],
        message: 'La capa de datos no conoce la interfaz ni el contenedor.',
      },
    ],
  }),

  // shared/: transversal (tema e idioma). No conoce negocio ni datos.
  restrict(['src/shared/**/*.{ts,tsx}'], {
    patterns: [
      {
        group: [...layer('domain'), ...layer('data'), ...layer('features'), ...layer('di')],
        message: 'shared/ es transversal y no conoce el negocio, los datos ni el contenedor.',
      },
    ],
  }),

  // di/: único lugar que ensambla data/ y domain/. Nada de interfaz.
  restrict(['src/di/**/*.{ts,tsx}'], {
    patterns: [
      {
        group: [...layer('features'), ...layer('shared'), ...layer('app')],
        message: 'El contenedor solo conoce domain/ y data/.',
      },
    ],
  }),

  // app/: solo rutas. Sin acceso a datos.
  restrict(['src/app/**/*.{ts,tsx}'], {
    patterns: [
      {
        group: DATA_ACCESS,
        message: 'Las rutas renderizan pantallas; datos e infraestructura llegan por casos de uso (@/di).',
      },
    ],
  }),

  // features/<nombre>/: una regla por funcionalidad.
  ...featureRules,
]);