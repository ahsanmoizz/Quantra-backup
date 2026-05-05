import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.quantra.trade',
  appName: 'Quantra',
  webDir: 'out',

  server: {
    url: 'https://quantratrade.com',
    cleartext: true
  }
};

export default config;
