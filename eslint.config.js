import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
export default tseslint.config({ ignores: ['dist', 'node_modules', 'playwright-report', 'test-results'] }, js.configs.recommended, ...tseslint.configs.recommended, { files: ['**/*.{ts,tsx}'], languageOptions: { globals: { ...globals.browser, ...globals.node } } }, { files: ['src/core/**/*.{ts,tsx}'], rules: { 'no-restricted-imports': ['error', { patterns: ['react', 'react/*', 'react-dom', 'react-dom/*'] }], 'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'indexedDB'] } });
