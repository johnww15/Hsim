import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Code that must run without a screen: no UI libraries, no browser.
const headless = '{rules,content}';

const browserOnly = Object.keys(globals.browser).filter((name) => !(name in globals.builtin));

// A path that climbs out of its folder names the file from src instead.
const noClimbing = {
  regex: '^\\.\\.(/|$)',
  message: 'Import with @/ rather than climbing with ../',
};

const noScreen = [
  noClimbing,
  {
    regex: '^(react|react-dom|@fluentui)($|/|-)',
    message: 'Simulation code must not depend on UI libraries.',
  },
  {
    regex: '(^|/)(app|styles|screens|browser)($|/)',
    message: 'Simulation code must not depend on UI modules.',
  },
];

// How combat works must not depend on what is tuned and added to it.
const noContent = {
  regex: '(^|/)content($|/)',
  message: 'Rules must not depend on content.',
};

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
    files: ['src/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { patterns: [noClimbing] }] },
  },
  {
    files: ['**/*.test.{ts,tsx}'],
    rules: { 'max-lines': 'off' },
  },
  {
    files: [`src/${headless}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': ['error', { patterns: noScreen }],
      'no-restricted-globals': ['error', ...browserOnly],
      // Real time and unseeded randomness would break identical replays.
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Use the seeded random source.' },
        { object: 'Date', property: 'now', message: 'Use simulation time.' },
      ],
    },
  },
  {
    // Tests and their helpers may fight a real boss with a real class.
    files: ['src/rules/**/*.ts'],
    ignores: ['**/*.test.ts', 'src/rules/**/testing/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [...noScreen, noContent] }],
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
