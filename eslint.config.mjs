// eslint.config.mjs
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import stylistic from '@stylistic/eslint-plugin';
import { FlatCompat } from '@eslint/eslintrc';

const __dirname = dirname(fileURLToPath(import.meta.url));
const compat = new FlatCompat({ baseDirectory: __dirname });

const eslintConfig = [
  {
    ignores: [
      '.next/**',
      '.demo/**',
      'node_modules/**',
      'coverage/**',
      'playwright-report/**',
      'next-env.d.ts',
    ],
  },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    plugins: {
      '@stylistic': stylistic,
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',

      '@stylistic/padding-line-between-statements': [
        'error',

        {
          blankLine: 'always',
          prev: '*',
          next: 'return',
        },

        {
          blankLine: 'always',
          prev: ['const', 'let'],
          next: ['if', 'for', 'while', 'switch', 'try', 'return'],
        },
        {
          blankLine: 'always',
          prev: ['if', 'for', 'while', 'switch', 'try'],
          next: ['const', 'let', 'return'],
        },

        {
          blankLine: 'always',
          prev: 'expression',
          next: ['const', 'let'],
        },
        {
          blankLine: 'always',
          prev: ['const', 'let'],
          next: 'expression',
        },

        {
          blankLine: 'always',
          prev: 'for',
          next: 'for',
        },
      ],
    },
  },
];

export default eslintConfig;
