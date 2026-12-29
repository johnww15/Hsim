import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Modules that must run without a screen: no UI libraries, no browser.
const headless = '{simulation,combat,entities,abilities,encounters,analytics}';

const browserOnly = Object.keys(globals.browser).filter((name) => !(name in globals.builtin));

export default defineConfig(
  globalIgnores(['dist', 'test-results', 'playwright-report']),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['**/*.{js,ts,tsx}'],
    rules: { 'max-lines': ['warn', 300] },
  },
  {
    files: ['**/*.test.{ts,tsx}'],
    rules: { 'max-lines': 'off' },
  },
  {
    files: [`src/modules/${headless}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(react|react-dom|react-redux|@reduxjs|@fluentui)($|/|-)',
              message: 'Simulation code must not depend on UI libraries.',
            },
            {
              regex: '(^|/)(app|store|styles|player|input|game-master|components)($|/)',
              message: 'Simulation code must not depend on UI modules.',
            },
          ],
        },
      ],
      'no-restricted-globals': ['error', ...browserOnly],
      // Real time and unseeded randomness would break identical replays.
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Use the seeded random source.' },
        { object: 'Date', property: 'now', message: 'Use simulation time.' },
      ],
    },
  },
  // Last, so no lint rule argues with the formatter about layout.
  prettier,
  {
    // After prettier, which turns this off. Braces around every body put a
    // condition and what it does on separate lines.
    files: ['**/*.{js,ts,tsx}'],
    rules: { curly: ['error', 'all'] },
  },
);
