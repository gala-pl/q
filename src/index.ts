// q — Public API entry point

import { QError, ErrorCode } from './errors.js';
import { equalBytes } from './bytes.js';
export { QError, ErrorCode } from './errors.js';
export { equalBytes } from './bytes.js';
export type { Bytes, Message, KeyPurpose, PublicKey, PrivateKey, KeyPair } from './types.js';

// Key management exports (including type guards)
export { isPublicKeyHandle, isPrivateKeyHandle } from './keys.js';

import * as keys from './keys.js';
import * as signatures from './signatures.js';
import * as kem from './kem.js';
import * as primitives from './primitives.js';
import * as encryption from './encryption.js';
import * as envelope from './envelope.js';
import * as migration from './migration.js';

export const q = {
  keys: {
    signing: keys.generateSigningKeyPair,
    kem: keys.generateKemKeyPair,
    encryption: () => {
      throw new QError(ErrorCode.UNSUPPORTED_RUNTIME, 'Gated feature');
    },
    importPublic: keys.importPublicKey,
    importPrivate: keys.importPrivateKey,
    exportPublic: keys.exportPublicKey,
    exportPrivate: keys.exportPrivateKey,
  },
  sign: signatures.sign,
  verify: signatures.verify,
  encapsulate: kem.encapsulate,
  decapsulate: kem.decapsulate,
  encrypt: encryption.encrypt,
  decrypt: encryption.decrypt,
  migrate: migration.migrate,
  inspect: envelope.inspect,
  hash: primitives.hash,
  random: primitives.random,
  equalBytes,
} as const;
