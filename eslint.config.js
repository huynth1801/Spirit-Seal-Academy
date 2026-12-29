// @ts-check
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', 'assets/**', 'public/**', 'coverage/**', 'eslint.config.js'] },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
      globals: { ...globals.browser },
    },
    rules: {
      // Zero `any` — xem ~/.claude/rules/typescript.md
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        { allowExpressions: true, allowTypedFunctionExpressions: true },
      ],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      // `_` ở đầu = cố ý không dùng (tham số bắt buộc của chữ ký Phaser / lớp cơ sở).
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
      // Nội suy số vào chuỗi báo lỗi là bình thường trong game; không bắt String() khắp nơi.
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  {
    // RÀO KIẾN TRÚC (docs/06-cong-nghe.md): src/rules là TS thuần, chạy headless.
    // Lọt một import Phaser vào đây là mất luôn khả năng test luật chơi không cần trình duyệt.
    files: ['src/rules/**/*.ts', 'src/data/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'phaser',
              message:
                'src/rules và src/data phải là TS thuần (test headless). Đưa phần cần Phaser sang src/game/.',
            },
          ],
          patterns: [{ group: ['../game/*', '../../game/*'], message: 'rules không được phụ thuộc game/.' }],
        },
      ],
    },
  },
  {
    files: ['**/*.test.ts'],
    rules: { '@typescript-eslint/no-non-null-assertion': 'off' },
  },
  {
    files: ['vite.config.ts', 'vitest.config.ts'],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    // Smoke test e2e chạy bằng Node thuần, ngoài tsconfig (không biên dịch).
    // `page.evaluate` chạy trong trình duyệt nên không kiểm kiểu từ đây được.
    files: ['tests/e2e/**/*.mjs'],
    languageOptions: {
      parserOptions: { projectService: false, project: null },
      globals: { ...globals.node },
    },
    extends: [tseslint.configs.disableTypeChecked],
    rules: {
      // Script thủ công: in kết quả ra stdout là việc chính của nó,
      // và kiểu trả về của hàm trợ giúp cục bộ không đem lại gì.
      'no-console': 'off',
      '@typescript-eslint/explicit-function-return-type': 'off',
    },
  },
);
