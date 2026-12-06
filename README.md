# q

Quantum-safe cryptography. Simply

> **Experimental. Not for production-sensitive use.**  
> This is an alpha preview of post-quantum signing and key encapsulation. Public-key encryption and migration are gated behind design review.

## Install

```bash
npm install @gala-pl/q
```

Requires Node.js **24.7.0 or later** (provisional; exact minimum TBD after runtime verification).

## Quick start

```ts
import { q } from '@gala-pl/q';

// Post-quantum signing (ML-DSA-65, FIPS 204)
const signKeys = await q.keys.signing();
const signature = await q.sign('hello world', signKeys.privateKey);
const valid = await q.verify('hello world', signature, signKeys.publicKey);
// valid === true

// Post-quantum key encapsulation (ML-KEM-768, FIPS 203)
const kemKeys = await q.keys.kem();
const { ciphertext, secret } = await q.encapsulate(kemKeys.publicKey);
const recovered = await q.decapsulate(ciphertext, kemKeys.privateKey);
// recovered === secret (32 bytes, never log it)
```

## Supported algorithms

| Capability | Algorithm | Standard |
|------------|-----------|----------|
| Signing | ML-DSA-65 | FIPS 204 |
| KEM | ML-KEM-768 | FIPS 203 |
| Hash | SHA-384 | FIPS 180-4 |
| Random | OS CSPRNG | — |

## Key management

```ts
// Export public key (SPKI DER)
const publicKeyDer = q.keys.exportPublic(signKeys.publicKey);

// Export private key (PKCS#8 DER, **unencrypted**, handle with care)
const privateKeyDer = q.keys.exportPrivate(signKeys.privateKey);

// Import keys
const importedPublic = q.keys.importPublic('signing', publicKeyDer);
const importedPrivate = q.keys.importPrivate('signing', privateKeyDer);
```

**Never** log private keys, shared secrets, or key material. Public key authenticity, access control, secure persistence, and rotation are application responsibilities.

## Utilities

```ts
// Cryptographic hash (SHA-384)
const digest = q.hash('data to hash'); // Uint8Array, 48 bytes

// Secure random bytes
const nonce = q.random(32); // Uint8Array, 32 bytes
```

## What q does not do (v0.1)

- Public-key encryption (`q.encrypt`, `q.decrypt`) — gated behind reviewed HPKE PQ profile
- Legacy migration (`q.migrate`) — requires encryption gate
- Automatic key persistence, CLI, policy engine, or framework integrations
- Fallback to classical cryptography
- Browser or WebCrypto support

## Security

- Uses native `node:crypto` only — no custom algorithm implementations
- Opaque key handles enforce purpose (`signing` | `kem` | `encryption`) at runtime
- Input validation, size limits, and snapshot semantics prevent misuse
- Private keys never serialized automatically or exposed in errors/logs

See [SECURITY.md](SECURITY.md) for vulnerability reporting.

## Ecosystem

q is part of the [Gala](https://github.com/gala-pl/gala) ecosystem but has **no technical dependency** on Gala. It is an independently installable library.

## License

Apache-2.0 — see [LICENSE](LICENSE).
