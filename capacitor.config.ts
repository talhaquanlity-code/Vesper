import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.vesper.app',
  appName: 'Vesper',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#F8F9FA'
    },
    Keyboard: {
      resize: 'body',
      style: 'LIGHT'
    }
  }
};

export default config;
