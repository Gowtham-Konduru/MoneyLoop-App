import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.moneyloop.app',
  appName: 'MoneyLoop',
  webDir: 'dist',
  server: {
    androidScheme: 'http',
    cleartext: true
  },
  backgroundColor: '#030213'
};

export default config;
