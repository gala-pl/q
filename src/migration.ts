// GATED — Explicit cryptographic migration (requires encryption gate)
// Not implemented in v0.1

import { QError } from './errors.js';

export interface MigrationOptions {
  from: {
    algorithm: 'RSA-OAEP-SHA256';
    privateKey: unknown; // KeyObject
  };
  to: {
    publicKey: unknown; // PublicKey<'encryption'>
  };
}

export function migrate(_ciphertext: Uint8Array, _options: MigrationOptions): Promise<Uint8Array> {
  throw QError.unsupportedRuntime('Migration is gated behind encryption design review (M3/M5)');
}
