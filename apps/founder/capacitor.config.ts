import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.taskbuddy.admin.staging',
  appName: 'TaskBuddy Admin Staging',
  webDir: 'www',
  plugins: {
    CapacitorUpdater: {
      version: '0.2.25',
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
