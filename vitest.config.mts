import { defineConfig } from "vitest/config";

// vite v6 네이티브 tsconfig paths 지원으로 vite-tsconfig-paths 플러그인 대체.
// @/* alias와 resolveJsonModule(resources.json import) 정합 유지.
export default defineConfig({
  resolve: {
    // @ts-expect-error vite v6 신규 옵션 — @types/vite 타입 정의에 아직 미반영될 수 있음
    tsconfigPaths: true,
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
