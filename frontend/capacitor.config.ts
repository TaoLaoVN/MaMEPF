import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.mamepf.app",
  appName: "MaMEPF",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
};

export default config;
