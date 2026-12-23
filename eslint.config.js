import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import prettier from 'eslint-config-prettier';

export default [
  {
    ignores: [
      'dist/**',
      '.astro/**',
      'node_modules/**',
      // Vendor analytics snippet — intentionally minified, can't pass our rules.
      'src/components/posthog.astro',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  jsxA11y.flatConfigs.recommended,
  {
    // Scripts that go to the page as they are.
    files: ['src/scripts/*.js'],
    languageOptions: {
      sourceType: 'script',
      globals: Object.fromEntries(
        ['document', 'location', 'addEventListener', 'getComputedStyle', 'matchMedia'].map(
          (name) => [name, 'readonly'],
        ),
      ),
    },
  },
  prettier,
];
