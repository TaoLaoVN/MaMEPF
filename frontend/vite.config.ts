import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";

const offline = process.env.VITE_OFFLINE === "1" || ["build:android", "build:site"].includes(process.env.npm_lifecycle_event ?? "");

export default defineConfig({
  plugins: [react()],
  define: offline ? { "import.meta.env.VITE_OFFLINE": JSON.stringify("1") } : undefined,
  resolve: {
    alias: {
      "@standards": fileURLToPath(new URL("../backend/standards_data", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // In development, proxy API calls to the FastAPI backend so the app can run
    // without CORS config. In production the app talks to VITE_API_BASE directly.
    proxy: {
      "/api": {
        target: process.env.MAME_API_TARGET || process.env.VITE_API_BASE || "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
