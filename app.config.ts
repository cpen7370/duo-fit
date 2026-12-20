import type { ExpoConfig } from 'expo/config';

// Web builds for GitHub Pages live under /<repo-name>. Set EXPO_BASE_URL when exporting.
const baseUrl = process.env.EXPO_BASE_URL || '';

const config: ExpoConfig = {
  name: 'Duo Fit',
  slug: 'duo-fit',
  scheme: 'duofit',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  ios: { supportsTablet: true, bundleIdentifier: 'com.duofit.app' },
  android: {
    package: 'com.duofit.app',
    versionCode: 1,
    adaptiveIcon: {
      backgroundColor: '#6C3BD1',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    softwareKeyboardLayoutMode: 'resize',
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
  ],
  experiments: { baseUrl },
  extra: {
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  },
};

export default config;
