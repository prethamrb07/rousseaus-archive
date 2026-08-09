import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.rousseausarchive.app',
  appName: "Rousseau's Archive",
  webDir: 'dist',
  ios: {
    contentInset: 'automatic',
    preferredContentMode: 'mobile',
    scheme: 'Rousseaus Archive',
  },
  server: {
    hostname: 'rousseausarchive.app',
    androidScheme: 'https',
    iosScheme: 'https',
  },
};

export default config;
