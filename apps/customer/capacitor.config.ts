import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.taskbuddy.customer',
  appName: 'TaskBuddy',
  webDir: 'www',
  plugins: {      logLevel: 1
    },
    CapacitorUpdater: {
      updateUrl: 'https://pmfsdxdtaeoahibvcqnx.supabase.co/functions/v1/taskbuddy-ota-update',
      autoUpdate: 'atBackground',
      allowModifyUrl: false
    }
  }
};

export default config;
