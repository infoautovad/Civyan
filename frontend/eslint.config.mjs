import js from '@eslint/js'
import prettier from 'eslint-config-prettier/flat'
import { defineConfig, globalIgnores } from 'eslint/config'
import vue from 'eslint-plugin-vue'
import globals from 'globals'
import typescript from 'typescript-eslint'

export default defineConfig(
  globalIgnores(['dist/', 'dist-pages/', 'playwright-report/', 'test-results/', 'coverage/']),
  {
    files: ['**/*.{js,mjs,mts,ts,vue}'],
    extends: [js.configs.recommended],
  },
  {
    files: ['**/*.{mts,ts,vue}'],
    extends: [typescript.configs.recommended],
  },
  vue.configs['flat/essential'],
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: typescript.parser } },
    // Vue SFC scripts use TypeScript; vue-tsc resolves type-only globals from lib.dom.
    rules: { 'no-undef': 'off' },
  },
  {
    files: ['src/**/*.{ts,vue}'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['*.{mjs,ts}', 'tests/**/*.ts', 'scripts/**/*.mts'],
    languageOptions: { globals: globals.node },
  },
  prettier,
)
