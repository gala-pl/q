import { defineConfig } from 'oxfmt';

export default defineConfig({
  // Use tabs for indentation (matching TypeScript default)
  indentStyle: 'tab',
  // Print width for line wrapping
  printWidth: 100,
  // Semicolons
  semi: true,
  // Single quotes
  singleQuote: true,
  // Trailing commas where valid
  trailingComma: 'es5',
  // Bracket spacing in object literals
  bracketSpacing: true,
  // Arrow function parentheses
  arrowParens: 'avoid',
  // End of line
  endOfLine: 'lf',
});