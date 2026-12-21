import eslint from '@eslint/js';
import angular from 'angular-eslint';
import boundaries from 'eslint-plugin-boundaries';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const boundarySettings = {
  'import/resolver': {
    typescript: {
      noWarnOnMultipleProjects: true,
      project: [
        './tsconfig.app.json',
        './tsconfig.spec.json',
        './projects/remote/tsconfig.app.json',
      ],
    },
  },
  'boundaries/elements': [
    { type: 'core', pattern: 'src/app/core' },
    { type: 'shared', pattern: 'src/app/shared' },
    { type: 'feature', pattern: 'src/app/features/*', capture: ['featureName'] },
    { type: 'legacy-feature', pattern: 'src/app/site-data' },
    { type: 'layout', pattern: 'src/app/layout' },
    { type: 'page', pattern: 'src/app/pages/*' },
  ],
  'boundaries/files': [
    { pattern: 'src/app/app.ts', category: 'host-composition-root' },
    { pattern: 'src/app/app.routes.ts', category: 'host-composition-root' },
  ],
};

const dependencyRules = {
  'boundaries/dependencies': [
    'error',
    {
      default: 'disallow',
      checkUnknownLocals: true,
      policies: [
        {
          from: { file: { categories: 'host-composition-root' } },
          allow: [
            { to: { element: { types: ['core', 'shared', 'feature', 'legacy-feature'] } } },
            { to: { element: { types: ['layout', 'page'] } } },
            { to: { file: { categories: 'host-composition-root' } } },
          ],
          message:
            'The host composition root may depend on application layers; lower-level boundary policies still apply in reverse.',
        },
        {
          from: { element: { type: 'core' } },
          allow: { to: { element: { type: 'core' } } },
          message: 'Core may only depend on core.',
        },
        {
          from: { element: { type: 'shared' } },
          allow: { to: { element: { type: 'shared' } } },
          message: 'Shared UI may only depend on shared UI.',
        },
        {
          from: { element: { type: 'feature' } },
          allow: [
            { to: { element: { types: ['core', 'shared'] } } },
            {
              to: {
                element: {
                  type: 'feature',
                  captured: {
                    featureName: '{{ from.element.captured.featureName }}',
                  },
                },
              },
            },
          ],
          message: 'A feature may depend on core, shared UI, or itself, but not another feature.',
        },
        {
          from: { element: { type: 'legacy-feature' } },
          allow: {
            to: { element: { types: ['core', 'shared', 'legacy-feature'] } },
          },
          message: 'A feature may not depend on another feature or an upper application layer.',
        },
        {
          from: { element: { type: 'layout' } },
          allow: {
            to: { element: { types: ['core', 'shared', 'layout'] } },
          },
          message: 'Layout may depend only on core, shared UI, and layout.',
        },
        {
          from: { element: { type: 'page' } },
          allow: {
            to: { element: { types: ['core', 'shared', 'feature'] } },
          },
          message: 'Pages may depend only on core, shared UI, and features.',
        },
      ],
    },
  ],
};

export default tseslint.config(
  {
    ignores: ['.angular/**', 'coverage/**', 'dist/**', 'playwright-report/**', 'test-results/**'],
  },
  {
    files: ['**/*.js', '**/*.mjs', '**/*.cjs'],
    extends: [eslint.configs.recommended],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ['scripts/fetch-data.js'],
    rules: {
      // Avoid changing this existing error-handling behavior as part of Phase 1.
      'preserve-caught-error': 'off',
    },
  },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommended,
      ...angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    plugins: { boundaries },
    settings: boundarySettings,
    rules: {
      ...dependencyRules,
      '@angular-eslint/prefer-inject': 'off',
    },
  },
  {
    files: ['projects/remote/**/*.ts'],
    rules: {
      // The remote is a separate application and is intentionally outside host layer boundaries.
      'boundaries/dependencies': 'off',
    },
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended],
  },
  {
    files: ['src/app/shared/ui/atoms/**/*.ts', 'src/app/shared/ui/molecules/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@angular/core',
              importNames: ['inject'],
              message: 'Atoms and molecules must not inject services.',
            },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.name='inject']",
          message: 'Atoms and molecules must not inject services.',
        },
        {
          selector: 'CallExpression[callee.type="MemberExpression"][callee.property.name="inject"]',
          message: 'Atoms and molecules must not inject services.',
        },
        {
          selector: 'MethodDefinition[kind="constructor"][value.params.length>0]',
          message: 'Atoms and molecules must not use constructor injection.',
        },
      ],
    },
  },
);
