# Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| 0.1.x (alpha) | ✅ Security fixes only |

Alpha releases are experimental and not for production-sensitive use.

## Reporting a Vulnerability

**Do not file public issues for security vulnerabilities.**

Email: **security@gala-pl.dev** (maintainer-confirmed address)

Include:
- Description of the vulnerability
- Steps to reproduce or proof-of-concept
- Affected versions
- Potential impact assessment

We will acknowledge receipt within 72 hours and provide a timeline for assessment and remediation.

## Disclosure Process

1. Report privately via the email above
2. Maintainers assess and validate
3. Fix developed and tested in private
4. Coordinated disclosure with CVE assignment if applicable
5. Public release of patch and advisory

## Security Model

q protects against:
- Quantum-vulnerable public-key primitives in new operations
- Malformed inputs and algorithm confusion
- Key-role confusion (signing vs KEM vs encryption)
- Accidental secret exposure in logs/errors
- Unauthenticated ciphertext modification (when encryption is approved)

q assumes:
- Trusted runtime and OS randomness
- Authentic public keys (caller responsibility)
- Uncompromised endpoint

Out of scope:
- Compromised hosts or malicious dependencies
- Physical side channels and traffic analysis
- Replay prevention, key distribution, password storage
- Application authorization

## Cryptographic Choices

| Capability | Algorithm | Source |
|------------|-----------|--------|
| Signing | ML-DSA-65 | Node.js `crypto.sign`/`crypto.verify` (FIPS 204) |
| KEM | ML-KEM-768 | Node.js `crypto.encapsulate`/`crypto.decapsulate` (FIPS 203) |
| Hash | SHA-384 | Node.js `crypto.createHash` |
| Random | OS CSPRNG | Node.js `crypto.randomBytes` |
| Legacy migration | RSA-OAEP-SHA256 | Node.js `crypto.privateDecrypt` (gated) |

No custom algorithms. No fallback to classical cryptography. No experimental WebCrypto.

## Key Handling

- Private keys: opaque `WeakMap`-backed handles, never auto-serialized
- Export: explicit `exportPrivate` returns unencrypted PKCS#8 DER — caller must protect
- Errors: never contain key material, secrets, or native error dumps

## Limits

| Input | Limit |
|-------|-------|
| DER key | 64 KiB |
| Message | 16 MiB |
| Random request | 1 MiB |

Engineering limits, not cryptographic maxima. Validated before allocation.

## ML-KEM Implicit Rejection

`q.decapsulate` preserves ML-KEM implicit rejection semantics: a modified same-length ciphertext returns a different secret, it does not throw. Only a higher-level authenticated protocol can verify the recovered secret.

## Verification Semantics

- `q.verify` returns `false` for invalid signatures (including wrong length)
- Invalid API usage or forged key handles **throw**
- Decryption fails with uniform `AUTHENTICATION_FAILED` where feasible
- No validity oracle exposed