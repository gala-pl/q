import { defineConfig } from 'oxlint';

export default defineConfig({
  // TypeScript parser options
  settings: {
    typescript: {
      // Use the project's tsconfig
      project: './tsconfig.json',
    },
  },
  // Rules
  rules: {
    // Enforce consistent type imports (type keyword for type-only imports)
    'consistent-type-imports': 'error',
    // Disallow unused variables (with underscore prefix allowed)
    'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    // Disallow explicit any (but allow in native boundary)
    'no-explicit-any': 'warn',
    // Require await for promises
    'require-await': 'error',
    // Disallow require() in ES modules
    'no-require-imports': 'error',
    // Disallow import() type annotations
    'no-import-type-side-effects': 'error',
    // Consistent return
    'consistent-return': 'error',
    // No unreachable code
    'no-unreachable': 'error',
    // No constant condition
    'no-constant-condition': 'warn',
    // No empty block
    'no-empty': 'error',
    // No debugger
    'no-debugger': 'error',
    // No duplicate imports
    'no-duplicate-imports': 'error',
    // Prefer const
    'prefer-const': 'error',
    // No var
    'no-var': 'error',
    // Prefer arrow callback
    'prefer-arrow-callback': 'warn',
    // No void
    'no-void': 'warn',
  },
  // Ignore patterns
  ignorePatterns: [
    'dist/',
    'node_modules/',
    '*.config.ts',
    '*.d.ts',
  ],
});