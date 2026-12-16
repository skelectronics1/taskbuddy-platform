import type { CapacitorConfig } from '@capacitor/cli';

const staging = process.env.TASKBUDDY_STAGING_BUILD === '1';
const stagingUrl = process.env.STAGING_SUPABASE_URL ?? '';
if (staging && !/^https:\/\/[a-z0-9]+\.supabase\.co$/i.test(stagingUrl)) {
  throw new Error('Staging build blocked: STAGING_SUPABASE_URL is missing or invalid.');
}
const stagingUrl = process.env.STAGING_SUPABASE_URL ?? '';
if (staging && !/^https:\/\/[a-z0-9]+\.supabase\.co$/i.test(stagingUrl)) {
  throw new Error('Staging build blocked: STAGING_SUPABASE_URL is missing or invalid.');
}
const config: CapacitorConfig = {
  appId: staging ? 'com.taskbuddy.customer.staging' : 'com.taskbuddy.customer',
  appName: staging ? 'TaskBuddy Staging' : 'TaskBuddy',
  webDir: 'www',
  plugins: {
    CapacitorUpdater: {
      version: staging ? '0.1.24-staging.1' : '0.1.24',
      updateUrl: staging ? stagingUrl + '/functions/v1/taskbuddy-ota-update' : 'https://pmfsdxdtaeoahibvcqnx.supabase.co/functions/v1/taskbuddy-ota-update',
      statsUrl: staging ? stagingUrl + '/functions/v1/taskbuddy-ota-update' : 'https://pmfsdxdtaeoahibvcqnx.supabase.co/functions/v1/taskbuddy-ota-update',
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
