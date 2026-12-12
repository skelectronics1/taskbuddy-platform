import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.taskbuddy.partner',
  appName: 'TaskBuddy Partner',
  webDir: 'www',
  plugins: {
    SocialLogin: { providers: ["google"], google: { mode: "online" } },
    CapacitorUpdater: {
      updateUrl: 'https://pmfsdxdtaeoahibvcqnx.supabase.co/functions/v1/taskbuddy-ota-update',
      autoUpdate: 'atBackground',
      allowModifyUrl: false
    }
  }
};

export default config;
