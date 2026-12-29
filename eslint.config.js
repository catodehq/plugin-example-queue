// The rules of catode itself: https://github.com/catodehq/catode/blob/main/eslint.config.js
import stylistic from '@stylistic/eslint-plugin';
import importX from 'eslint-plugin-import-x';
import tseslint from 'typescript-eslint';
import { specifierNewline } from './eslint/specifier-newline.js';

const stylisticBase = stylistic.configs.customize({
  indent: 2,
  quotes: 'single',
  semi: true,
  arrowParens: true,
  braceStyle: '1tbs',
  commaDangle: 'always-multiline',
  quoteProps: 'as-needed',
});

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'data/**',
    ],
  },
  ...tseslint.configs.recommended,
  stylisticBase,
  {
    plugins: {
      'import-x': importX,
      '@stylistic': stylistic,
      custom: { rules: { 'specifier-newline': specifierNewline } },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/consistent-type-definitions': [
        'error',
        'type',
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { fixStyle: 'separate-type-imports' },
      ],
      'import-x/consistent-type-specifier-style': [
        'error',
        'prefer-top-level',
      ],
      'import-x/order': [
        'error',
        {
          groups: [
            'builtin',
            'external',
            'internal',
            'parent',
            'sibling',
            'index',
          ],
          pathGroups: [
            {
              pattern: '@catode/**',
              group: 'internal',
            },
          ],
          pathGroupsExcludedImportTypes: ['builtin'],
          'newlines-between': 'never',
          alphabetize: {
            order: 'asc',
            caseInsensitive: true,
          },
        },
      ],
      curly: [
        'error',
        'all',
      ],

      '@stylistic/object-curly-newline': [
        'error',
        {
          ObjectExpression: {
            multiline: true,
            minProperties: 2,
            consistent: true,
          },
          ObjectPattern: {
            multiline: true,
            minProperties: 2,
            consistent: true,
          },
          ImportDeclaration: {
            multiline: true,
            minProperties: 2,
            consistent: true,
          },
          ExportDeclaration: {
            multiline: true,
            minProperties: 2,
            consistent: true,
          },
        },
      ],
      '@stylistic/object-property-newline': [
        'error',
        { allowAllPropertiesOnSameLine: false },
      ],
      '@stylistic/array-bracket-newline': [
        'error',
        {
          multiline: true,
          minItems: 2,
        },
      ],
      '@stylistic/array-element-newline': [
        'error',
        {
          multiline: true,
          minItems: 2,
        },
      ],
      '@stylistic/function-paren-newline': [
        'error',
        { minItems: 2 },
      ],
      '@stylistic/function-call-argument-newline': [
        'error',
        'always',
      ],

      'custom/specifier-newline': 'error',
    },
  },
  {
    // Catode provides these packages. A second copy in the plugin would not work with the gateway.
    files: ['src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'zod',
              message: 'Import `z` from \'@catode/catode\'.',
            },
            {
              name: 'fastify',
              message: 'Use the type `HttpServer` from \'@catode/catode\'.',
            },
            {
              name: 'yargs',
              message: 'Use the types `Argv` and `Arguments` from \'@catode/catode\'.',
            },
          ],
        },
      ],
    },
  },
);
