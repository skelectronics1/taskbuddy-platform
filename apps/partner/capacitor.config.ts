import type { CapacitorConfig } from '@capacitor/cli';

const staging = process.env.TASKBUDDY_STAGING_BUILD === '1';
const config: CapacitorConfig = {
  appId: staging ? 'com.taskbuddy.partner.staging' : 'com.taskbuddy.partner',
  appName: staging ? 'TaskBuddy Partner Staging' : 'TaskBuddy Partner',
  webDir: 'www',
  plugins: {
    CapacitorUpdater: {
      version: staging ? '0.1.27-staging.1' : '0.1.27',
      updateUrl: staging
        ? 'https://ikiwbynlobyyquiwwymp.supabase.co/functions/v1/taskbuddy-ota-update'
        : 'https://pmfsdxdtaeoahibvcqnx.supabase.co/functions/v1/taskbuddy-ota-update',
      statsUrl: staging
        ? 'https://ikiwbynlobyyquiwwymp.supabase.co/functions/v1/taskbuddy-ota-update'
        : 'https://pmfsdxdtaeoahibvcqnx.supabase.co/functions/v1/taskbuddy-ota-update',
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
