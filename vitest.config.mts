import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

// .mts 확장자로 ESM 로드를 보장한다(vite-tsconfig-paths는 ESM-only).
// @/* alias(tsconfig paths)와 resolveJsonModule(resources.json import) 정합을 위해
// vite-tsconfig-paths 플러그인을 사용한다.
export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
