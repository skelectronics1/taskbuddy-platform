import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.taskbuddy.customer.staging',
  appName: 'TaskBuddy Staging',
  webDir: 'www',
  plugins: {
    CapacitorUpdater: {
      version: '0.1.27',
      updateUrl: 'https://ikiwbynlobyyquiwwymp.supabase.co/functions/v1/taskbuddy-ota-update',
      statsUrl: 'https://ikiwbynlobyyquiwwymp.supabase.co/functions/v1/taskbuddy-ota-update',
      autoUpdate: 'none',
      appReadyTimeout: 10000,
      autoDeleteFailed: true,
      autoDeletePrevious: false,
      resetWhenUpdate: true,
      allowModifyUrl: false
    }
  }
};

export default config;
