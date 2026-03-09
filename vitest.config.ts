import path from "path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  esbuild: {
    jsx: "automatic",
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    css: false,
    exclude: ["tests/e2e/**", "node_modules/**", ".next/**"],
    coverage: {
      include: [
        "src/lib/**/*.ts",
        "src/components/ui/ConstituencyModal.tsx",
        "src/components/ui/Toast.tsx",
        "src/components/ui/ToastManager.tsx",
        "src/components/ui/SearchLoadingOverlay.tsx",
        "src/contexts/ToastContext.tsx",
        "src/hooks/useExtractFeatures.ts",
      ],
      exclude: [
        "src/lib/supabase/**/*.ts",
      ],
      thresholds: {
        lines: 70,
        branches: 55,
        functions: 60,
        statements: 70,
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
