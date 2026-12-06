# Threat Model — q

## Scope

This document describes the threat model for q v0.1 (signing and KEM only). Encryption and migration are gated and not included in this analysis.

## Assets Protected

1. **Private keys** (ML-DSA-65 signing keys, ML-KEM-768 decapsulation keys)
2. **Shared secrets** (ML-KEM-768 encapsulated secrets)
3. **Signature integrity** (ML-DSA-65 signatures)
4. **Randomness quality** (CSPRNG output)

## Threats In Scope

| Threat | Mitigation |
|--------|------------|
| Quantum-vulnerable public-key primitives in new operations | ML-DSA-65 (FIPS 204) and ML-KEM-768 (FIPS 203) only |
| Malformed inputs causing parser/validation bypass | Strict input validation, size limits, exact DER consumption |
| Algorithm confusion (signing key used for KEM or vice versa) | Opaque handles with runtime purpose enforcement |
| Key-role confusion (public key used as private or vice versa) | Opaque handles with runtime kind enforcement |
| Accidental secret exposure in logs, errors, JSON serialization | Private keys never auto-serialized; errors sanitized; no `__proto__` pollution |
| Unauthenticated ciphertext modification (future encryption) | Gated — not in v0.1 |
| Harvest-now-decrypt-later on classical RSA/ECDH | q provides PQ alternatives; migration is explicit and gated |

## Threats Out of Scope

- Compromised host / malicious dependencies beyond supply-chain controls
- Physical side channels (timing, power, EM)
- Traffic analysis and metadata leakage
- Replay prevention (application responsibility)
- Key distribution and public key authenticity (caller responsibility)
- Password storage / key derivation (not a password hashing library)
- Application authorization and access control
- Denial of service via resource exhaustion (caller must rate-limit)
- Malicious runtime / compromised OS randomness

## Trust Boundaries

```
Application (caller)
    │
    ├── Public keys (trusted, caller-verified)
    ├── Private keys (opaque handles, never leave q)
    ├── Messages to sign (untrusted, validated)
    ├── Signatures (untrusted, verified)
    ├── KEM public keys (trusted, caller-verified)
    ├── KEM ciphertexts (untrusted, validated)
    └── Shared secrets (sensitive, returned to caller)
```

q assumes:
- Node.js runtime is trustworthy and uncompromised
- OS CSPRNG (`crypto.randomBytes`) provides cryptographically secure randomness
- Public keys provided to q are authentic (caller verifies out-of-band)
- Caller protects returned secrets (shared secrets, private key exports)

## Attacker Capabilities

- Supply arbitrary byte sequences to all q APIs
- Observe historical ciphertexts and signatures
- Cause q to process malformed, oversized, or truncated inputs
- Attempt to forge key handles or confuse key purposes
- Measure timing of operations (no constant-time claims for JS layer)

## Security Properties

### ML-DSA-65 Signing
- **Unforgeability**: Under chosen-message attack, assuming ML-DSA-65 security
- **Key separation**: Signing keys cannot be used for KEM or encryption
- **Verification**: Returns `false` for invalid signatures; throws for invalid API usage

### ML-KEM-768 Encapsulation
- **IND-CCA2**: Assuming ML-KEM-768 security
- **Implicit rejection**: Decapsulation of modified ciphertext returns pseudo-random secret, does not throw
- **Key separation**: KEM keys cannot be used for signing or encryption
- **Freshness**: Each encapsulation produces independent ciphertext/secret pair

### Hash (SHA-384)
- **Collision resistance**: 192-bit security level
- **Preimage resistance**: 384-bit security level
- **Not for password hashing**: No salt, no iteration

### Random (OS CSPRNG)
- **Entropy**: OS-provided, no user-space mixing
- **No backtracking resistance claim**: Depends on OS implementation

## Limits and DoS Considerations

| Input | Limit | Rationale |
|-------|-------|-----------|
| DER key import | 64 KiB | Prevents allocation attacks |
| Message signing | 16 MiB | Bounds memory for hashing |
| Random request | 1 MiB | Bounds allocation |
| KEM ciphertext | 1088 bytes (exact) | Fixed by algorithm |

Caller must rate-limit expensive operations (key generation, signing, KEM).

## Cryptographic Assumptions

- ML-DSA-65 security per FIPS 204 / NIST SP 800-227
- ML-KEM-768 security per FIPS 203 / NIST SP 800-227
- SHA-384 security per FIPS 180-4
- Node.js `crypto` module correctly implements above
- No side-channel resistance claimed beyond Node.js provider

## Residual Risk

- **Runtime dependency**: Security depends on Node.js crypto implementation quality
- **No FIPS validation**: q uses FIPS algorithms but is not FIPS-validated
- **No formal verification**: Implementation not formally verified
- **JavaScript limitations**: No constant-time guarantees, GC may leave key material in memory
- **Key export**: `exportPrivate` returns unencrypted PKCS#8 DER — caller must protect

## Future Considerations (Post v0.1)

- Encryption envelope authentication and replay analysis
- Migration failure modes and plaintext handling
- Side-channel resistance evaluation for approved encryption profile
- Key compromise and rotation procedures