import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // rules/ là TS thuần, không cần DOM — chạy node env cho nhanh
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: { include: ['src/rules/**', 'src/data/**'], reporter: ['text', 'json-summary'] },
  },
});
