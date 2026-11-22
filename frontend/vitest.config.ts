import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@standards": fileURLToPath(new URL("../backend/standards_data", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/engines/**/*.test.ts", "src/lib/**/*.test.ts"],
  },
});
