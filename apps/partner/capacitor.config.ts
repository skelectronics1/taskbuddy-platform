import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.taskbuddy.partner',
  appName: 'TaskBuddy Partner',
  webDir: 'www',
  plugins: {
    CapacitorUpdater: {
      version: '0.1.27',
      updateUrl: 'https://pmfsdxdtaeoahibvcqnx.supabase.co/functions/v1/taskbuddy-ota-update',
      statsUrl: 'https://pmfsdxdtaeoahibvcqnx.supabase.co/functions/v1/taskbuddy-ota-update',
      autoUpdate: 'atBackground',
      appReadyTimeout: 10000,
      autoDeleteFailed: true,
      autoDeletePrevious: false,
      resetWhenUpdate: true,
      allowModifyUrl: false
    }
  }
};

export default config;
