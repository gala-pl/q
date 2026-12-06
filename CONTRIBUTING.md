# Contributing to q

## Development Setup

```bash
git clone https://github.com/gala-pl/q
cd q
npm ci
```

## Commands

| Command | Purpose |
|---------|---------|
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run typecheck` | Strict TypeScript check |
| `npm run lint` | ESLint |
| `npm run format:check` | Prettier formatting check |
| `npm run test` | Run unit and integration tests |
| `npm run check` | All quality gates |

All gates must pass before submitting changes.

## Code Style

- TypeScript strict mode, no `any`, no unsafe casts except documented native boundaries
- ESM only, `node:crypto` imported only in `src/native.ts`
- Functions over classes; no provider framework or DI
- Security rules from `AGENTS.md` are mandatory

## Testing

- Unit tests in `tests/unit/`
- Integration tests in `tests/integration/`
- Type tests in `tests/types/`
- Use `node:test` and `node:assert/strict`
- Target ≥90% coverage of security-sensitive code
- Fuzz parser/import boundaries with reproducible seeds

## Pull Requests

1. Branch from `main`
2. Run `npm run check` locally
3. No TODO crypto paths, stubs, or placeholder exports
4. Update `PROGRESS.md` and `docs/decisions.md` for architectural changes
5. No auto-publish; maintainer approval required

## Security

- Never implement custom algorithms
- Never expose secrets in logs, errors, or tests
- Report vulnerabilities privately per `SECURITY.md`

## License

By contributing, you agree your contributions are licensed under Apache-2.0.