# q — Agent Instructions

## Scope

`q` is a minimal TypeScript library for post-quantum cryptography and explicit cryptographic migration. It complements the Gala ecosystem but has no technical dependency on Gala.

**Supported algorithms (v0.1):**
- ML-DSA-65 (FIPS 204) — signing
- ML-KEM-768 (FIPS 203) — key encapsulation
- SHA-384 — hashing
- OS CSPRNG — random bytes

**Gated features (not in v0.1):**
- Public-key encryption (requires reviewed HPKE PQ profile)
- Migration (requires encryption gate)

## Commands

```bash
npm ci                    # Clean install
npm run build             # Compile to dist/ (tsc-rs)
npm run typecheck         # TypeScript strict check (tsc-rs)
npm run lint              # oxlint
npm run format:check      # oxfmt check
npm run format            # oxfmt fix
npm run test              # Unit + integration tests (node:test)
npm run test:types        # Type tests (tsc-rs)
npm run check             # All gates (typecheck, lint, format, test)
npm run pack:check        # Verify package contents
```

## Module Boundaries

```
src/
├── index.ts          # Public exports only
├── types.ts          # Public types (Bytes, KeyPair, etc.)
├── errors.ts         # QError, error codes
├── bytes.ts          # Byte validation, limits, snapshots
├── keys.ts           # Key generation, import/export, opaque handles
├── signatures.ts     # ML-DSA-65 sign/verify
├── kem.ts            # ML-KEM-768 encapsulate/decapsulate
├── primitives.ts     # hash(), random()
├── native.ts         # Node crypto boundary, capability checks
├── encryption.ts     # GATED — not implemented
├── envelope.ts       # GATED — not implemented
└── migration.ts      # GATED — not implemented
```

- `native.ts` is the only module importing `node:crypto` directly.
- All other modules use `native.ts` for cryptographic operations.
- No provider framework, no dependency injection, no public internals.

## Security Rules (Mandatory)

1. **Never** implement custom cryptographic algorithms. Use native `node:crypto` only.
2. **Never** serialize private keys automatically or expose them in logs/errors.
3. **Never** fall back to classical cryptography or experimental WebCrypto.
4. **Always** validate input types, sizes, algorithms, roles before native calls.
5. **Always** use opaque handles (WeakMap-backed) for keys; enforce purpose at runtime.
6. **Always** snapshot mutable caller byte inputs before async work.
7. **Always** clear owned sensitive buffers in `finally` blocks where practical.
8. **Never** expose uninitialized buffer memory.
9. **Throw** `UNSUPPORTED_RUNTIME` or `UNSUPPORTED_ALGORITHM` when native support is absent.
10. **Reject** forged handles, wrong key purposes, trailing DER data.

## Release Gates

| Milestone | Gate |
|-----------|------|
| M0 | Clean install/build/test; no crypto stubs exported |
| M1 | Keys, utilities, negative tests pass |
| M2 | ML-DSA-65 + ML-KEM-768 working; interoperability verified; preview candidate |
| M3 | Encryption design reviewed; if unavailable → BLOCKED |
| M4 | Approved encryption profile implemented; vectors + interop pass |
| M5 | RSA-OAEP-SHA256 migration implemented; e2e example works |
| M6 | CI matrix green; fuzzing/coverage/benchmarks recorded; security review done; maintainer approval |

**Do not publish without maintainer authorization.** Alpha releases are experimental and not for production-sensitive use.

## Documentation Links

- Threat model: `docs/threat-model.md`
- Decisions log: `docs/decisions.md`
- Progress tracker: `PROGRESS.md`