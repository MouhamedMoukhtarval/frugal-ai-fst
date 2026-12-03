import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  { ignores: ['dist/', 'dist-embed/', 'dev-dist/', 'node_modules/', 'public/knowledge/'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['src/domain/**/*.ts'],
    rules: {
      // Hexagonal rule: the domain depends on nothing outside itself.
      'no-restricted-imports': [
        'error',
        { patterns: ['../application/*', '../infrastructure/*', '../ui/*', 'minisearch'] },
      ],
    },
  },
  {
    files: ['src/application/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: ['../infrastructure/*', '../ui/*'] }],
    },
  },
);
