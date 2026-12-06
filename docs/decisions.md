# Decisions Log — q

## Format

Each decision records:
- **ID**: Sequential identifier
- **Date**: YYYY-MM-DD
- **Status**: Accepted | Rejected | Superseded
- **Context**: Problem statement
- **Decision**: Chosen approach
- **Rationale**: Justification
- **Consequences**: Trade-offs and follow-up

---

## DEC-001: Module Structure — Single Native Boundary

**Date**: 2026-12-06  
**Status**: Accepted

**Context**: Need to isolate Node.js `crypto` imports for security auditability and testing.

**Decision**: Only `src/native.ts` imports `node:crypto` directly. All other modules use `native.ts` functions.

**Rationale**:
- Single choke point for all native crypto calls
- Easier to audit, test, and replace if needed
- No provider framework or dependency injection complexity
- Aligns with plan's module boundaries

**Consequences**:
- `native.ts` uses `any` casts for ML-DSA/ML-KEM algorithm names (Node 22 types lack them)
- Async functions wrap callback-based Node APIs in Promises
- Synchronous functions (hash, random) use `crypto` directly

---

## DEC-002: Opaque Key Handles — WeakMap + Brand Property

**Date**: 2026-12-06  
**Status**: Accepted

**Context**: Need runtime enforcement of key purpose (`signing` | `kem` | `encryption`) and kind (`public` | `private`). TypeScript brands alone are erased at runtime.

**Decision**: 
- WeakMap maps branded handle objects to internal `KeyObject`
- Handle objects carry `__brand: { purpose, kind }` property
- All operations validate handle via WeakMap lookup and brand check

**Rationale**:
- WeakMap prevents handle enumeration and memory leaks
- Brand property enables runtime checks without exposing internals
- Forged handles (objects not in WeakMap) rejected
- Wrong purpose/kind rejected at runtime

**Consequences**:
- Slight overhead per operation (WeakMap get + brand check)
- Handles not serializable (intentional — use export/import)
- TypeScript brands still used for compile-time safety

---

## DEC-003: Error Handling — QError with Stable Codes

**Date**: 2026-12-06  
**Status**: Accepted

**Context**: Need consistent, safe error reporting without leaking secrets.

**Decision**:
- `QError` class extends `Error` with `code: ErrorCode` enum
- Static factory methods for each error type
- `cause` chaining supported via `Error` constructor option
- No sensitive data in messages (no key bytes, secrets, native error dumps)

**Rationale**:
- Stable codes enable programmatic handling
- Enum prevents typos and ensures exhaustive handling
- Cause chaining preserves debug context without exposure
- Aligns with plan's error code list

**Consequences**:
- Callers must handle `QError` specifically for crypto failures
- `verify` returns `false` for invalid signatures (not an error)
- `decapsulate` never throws for valid-length ciphertexts (implicit rejection)

---

## DEC-004: Byte Handling — Snapshot Semantics and Limits

**Date**: 2026-12-06  
**Status**: Accepted

**Context**: Prevent mutation during async operations, bound allocations, avoid uninitialized memory.

**Decision**:
- `snapshot()` copies input `Uint8Array` before async work
- `snapshotMessage()` handles both `string` and `Uint8Array`
- Hard limits: DER 64 KiB, Message 16 MiB, Random 1 MiB
- `validateBytes()` / `validateMessage()` check type, size, bounds
- `clearBuffer()` zeroes owned sensitive buffers in `finally` blocks

**Rationale**:
- Caller may mutate byte arrays after passing to async functions
- Limits prevent DoS via oversized allocations
- Zeroization reduces (but doesn't eliminate) memory retention
- Subarray offsets handled correctly by `Uint8Array` copy

**Consequences**:
- Small performance cost for copying
- Caller-owned buffers not cleared (only q-owned temporaries)
- Empty inputs allowed (zero-length arrays/strings)

---

## DEC-005: Gated Features — Explicit UNSUPPORTED_RUNTIME

**Date**: 2026-12-06  
**Status**: Accepted

**Context**: Encryption, envelope, migration are gated behind design review (M3+). Must not export stubs or insecure substitutes.

**Decision**:
- Gated modules (`encryption.ts`, `envelope.ts`, `migration.ts`) export functions that throw `QError.unsupportedRuntime('Gated feature')`
- Public API `q.encrypt`, `q.decrypt`, `q.migrate`, `q.inspect` point to these throwers
- No placeholder implementations, no "TODO" exports

**Rationale**:
- Clear signal to callers: feature not available, not broken
- Prevents accidental use of incomplete crypto
- Aligns with plan: "Ship only the signing/KEM preview, without stubs or insecure substitutes"

**Consequences**:
- TypeScript types for gated features still exported (for future compatibility)
- Callers can detect gated features via try/catch on `UNSUPPORTED_RUNTIME`

---

## DEC-006: Key Export Format — Standard DER Only

**Date**: 2026-12-06  
**Status**: Accepted

**Context**: Need interoperable key serialization without inventing formats.

**Decision**:
- Public keys: SPKI DER (`key.export({ type: 'spki', format: 'der' })`)
- Private keys: PKCS#8 DER (`key.export({ type: 'pkcs8', format: 'der' })`)
- Private key export explicitly documented as **unencrypted sensitive bytes**
- No custom format, no automatic persistence, no encryption of private keys

**Rationale**:
- Standard formats ensure interoperability with other tools
- PKCS#8 is the standard for private key storage
- Caller responsible for encrypting private keys at rest
- No q-specific format to maintain or document

**Consequences**:
- Caller MUST protect exported private keys (encryption, access control)
- No key metadata (purpose, creation time) in DER — caller must track separately
- KEM and encryption keys have same algorithm but different purpose; DER doesn't preserve this distinction

---

## DEC-007: ML-KEM Implicit Rejection Semantics

**Date**: 2026-12-06  
**Status**: Accepted

**Context**: ML-KEM decapsulation of invalid/modified ciphertext must not leak validity via errors.

**Decision**:
- `decapsulate` validates ciphertext length (exact 1088 bytes for ML-KEM-768)
- For valid-length ciphertexts, returns whatever native `decapsulate` produces
- Native ML-KEM implements implicit rejection (returns pseudo-random secret)
- No validity oracle, no ciphertext validity check exposed

**Rationale**:
- Required by ML-KEM specification (FIPS 203)
- Prevents chosen-ciphertext attacks via error oracle
- Higher-level authenticated protocol must verify secret correctness

**Consequences**:
- Callers cannot distinguish "valid but wrong key" from "invalid ciphertext" via q API
- Application must use authenticated encryption or MAC on shared secret

---

## DEC-008: Runtime Capability Checks — Throw on Missing Support

**Date**: 2026-12-06  
**Status**: Accepted

**Context**: Node.js native support for ML-DSA/ML-KEM varies by build/provider. Must not silently fall back.

**Decision**:
- `checkRuntimeSupport()` verifies all required algorithms at startup (optional, caller-invoked)
- `checkAlgorithmSupport()` caches per-algorithm availability
- `requireAlgorithm()` throws `UNSUPPORTED_ALGORITHM` if missing
- Key generation, sign, verify, encapsulate, decapsulate will throw if native call fails

**Rationale**:
- Fail fast and clearly when runtime lacks required crypto
- No silent fallback to classical crypto or experimental WebCrypto
- Caching avoids repeated probe overhead

**Consequences**:
- Callers should invoke `checkRuntimeSupport()` early or handle `UNSUPPORTED_RUNTIME`
- M1/M2 tests will be skipped or fail on Node <24 without PQ support

---

## DEC-009: Version and Package Scope — @gala-pl/q

**Date**: 2026-12-06  
**Status**: Accepted

**Context**: Need npm package name and versioning strategy.

**Decision**:
- Package name: `@gala-pl/q` (scoped to Gala org)
- Version: `0.1.0-alpha.0` (semver pre-release)
- Engines: `node >=24.7.0` (provisional)
- No CommonJS, ESM only
- No postinstall, no telemetry, no network access

**Rationale**:
- Aligns with Gala ecosystem branding
- Alpha prefix signals experimental status
- Scoped package avoids name collisions
- Minimal package surface reduces supply chain risk

**Consequences**:
- npm scope `@gala-pl` must be authorized before publish
- Node 24.7.0 requirement may adjust after runtime verification

---

## DEC-010: Test Strategy — Node.js Native Test Runner

**Date**: 2026-12-06  
**Status**: Accepted

**Context**: Need testing approach without heavy test framework dependencies.

**Decision**:
- Use `node:test` and `node:assert/strict` (built-in since Node 18+)
- Unit tests in `tests/unit/`, integration in `tests/integration/`, type tests in `tests/types/`
- Compile test TS with separate `tsconfig.test.json`
- No production RNG override for vector testing
- Fuzz parser boundaries with reproducible seeds

**Rationale**:
- Zero additional test dependencies
- Native test runner is fast and stable
- Type tests via `tsc --noEmit` catch API misuse
- Aligns with plan's testing requirements

**Consequences**:
- Test files use `.test.ts` suffix for runner discovery
- Coverage via `node --experimental-test-coverage` (Node 20+)
- No Jest/Vitest config to maintain