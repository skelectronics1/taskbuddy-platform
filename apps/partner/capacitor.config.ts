import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.taskbuddy.partner',
  appName: 'TaskBuddy Partner',
  webDir: 'www',
  plugins: {
    CapacitorUpdater: {
      updateUrl: 'https://pmfsdxdtaeoahibvcqnx.supabase.co/functions/v1/taskbuddy-ota-update',
      autoUpdate: 'atBackground',
      appReadyTimeout: 30000,
      resetWhenUpdate: true,
      allowModifyUrl: false
    }
  }
};

export default config;
