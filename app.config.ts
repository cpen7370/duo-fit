import type { ExpoConfig } from 'expo/config';

// Public Supabase values. The anon key is meant to ship inside the app; the
// database's row level security rules decide what each person can read or change.
const SUPABASE_URL = 'https://mskhzkhkaiszvcaxrbbf.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1za2h6a2hrYWlzenZjYXhyYmJmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3ODUxMTQsImV4cCI6MjExMzM2MTExNH0.nYSUGnBxGaB9Jpsmw5tXJgLyOIvu_rUKVs3jsNB-b3k';

// Web builds for GitHub Pages live under /<repo-name>. Set EXPO_BASE_URL when exporting.
const baseUrl = process.env.EXPO_BASE_URL || '';

// Set by the Android build on GitHub (its run number). Must go up with every build
// so Android treats each new APK as an update.
const build = Number(process.env.APP_BUILD) || 1;

const config: ExpoConfig = {
  name: 'Duo Fit',
  slug: 'duo-fit',
  scheme: 'duofit',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  ios: { supportsTablet: true, bundleIdentifier: 'com.duofit.app' },
  android: {
    package: 'com.duofit.app',
    versionCode: build,
    adaptiveIcon: {
      backgroundColor: '#6C3BD1',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    softwareKeyboardLayoutMode: 'resize',
    // Read only: steps, weight and workouts from Health Connect (Google Fit, Samsung Health and others).
    permissions: ['android.permission.health.READ_STEPS', 'android.permission.health.READ_WEIGHT', 'android.permission.health.READ_EXERCISE'],
    predictiveBackGestureEnabled: false,
  },
  web: {
    favicon: './assets/favicon.png',
    output: 'single',
    bundler: 'metro',
    name: 'Duo Fit',
    shortName: 'Duo Fit',
    themeColor: '#6C3BD1',
    backgroundColor: '#F6F4F1',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      { image: './assets/splash-icon.png', imageWidth: 200, backgroundColor: '#6C3BD1' },
    ],
    ['expo-camera', { cameraPermission: 'Duo Fit uses the camera to scan food barcodes.', recordAudioAndroid: false }],
    'react-native-health-connect',
    ['expo-build-properties', { android: { minSdkVersion: 26 } }],
  ],
  experiments: { baseUrl },
  extra: {
    build,
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL || SUPABASE_URL,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || SUPABASE_ANON_KEY,
  },
};

export default config;
