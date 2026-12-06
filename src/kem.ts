/**
 * ML-KEM-768 key encapsulation (FIPS 203).
 *
 * Provides encapsulation and decapsulation using the ML-KEM-768 algorithm
 * via Node.js native crypto bindings.
 *
 * Implements implicit rejection semantics: decapsulation of a modified
 * valid-length ciphertext returns a pseudo-random secret rather than throwing.
 */

import { QError } from './errors.js';
import { validateBytes, snapshot } from './bytes.js';
import type { PublicKey, PrivateKey } from './types.js';
import { PrivateKeyHandle, PublicKeyHandle } from './keys.js';
import * as native from './native.js';

/** Expected ML-KEM-768 ciphertext length in bytes. */
const ML_KEM_768_CIPHERTEXT_LENGTH = 1088;

/** Expected ML-KEM-768 shared secret length in bytes. */
const ML_KEM_768_SECRET_LENGTH = 32;

/**
 * Result of key encapsulation.
 */
export interface EncapsulationResult {
  /** The encapsulated ciphertext (1088 bytes). */
  ciphertext: Uint8Array;

  /** The shared secret (32 bytes). */
  secret: Uint8Array;
}

/**
 * Encapsulates a shared secret to a public key.
 * Each call produces a fresh ciphertext and secret pair.
 * @param publicKey - The public key handle for encapsulation
 * @returns A Promise resolving to the ciphertext and shared secret
 * @throws QError if key is invalid, not a KEM key, or encapsulation fails
 */
export async function encapsulate(publicKey: PublicKey<'kem'>): Promise<EncapsulationResult> {
  // Verify the key is a valid PublicKeyHandle for KEM
  if (!(publicKey instanceof PublicKeyHandle)) {
    throw QError.invalidKey('Invalid or forged public key handle');
  }
  publicKey.verify('kem', PublicKeyHandle.brand);

  const result = await native.encapsulate(publicKey.key);

  if (result.ciphertext.byteLength !== ML_KEM_768_CIPHERTEXT_LENGTH) {
    throw QError.cryptoFailed(
      `Unexpected ciphertext length: ${result.ciphertext.byteLength}, expected ${ML_KEM_768_CIPHERTEXT_LENGTH}`
    );
  }
  if (result.secret.byteLength !== ML_KEM_768_SECRET_LENGTH) {
    throw QError.cryptoFailed(
      `Unexpected secret length: ${result.secret.byteLength}, expected ${ML_KEM_768_SECRET_LENGTH}`
    );
  }

  return {
    ciphertext: snapshot(result.ciphertext),
    secret: snapshot(result.secret),
  };
}

/**
 * Decapsulates a shared secret from a ciphertext using a private key.
 * Implements ML-KEM implicit rejection: modified valid-length ciphertexts
 * return a pseudo-random secret rather than throwing.
 * @param ciphertext - The ciphertext to decapsulate (must be exactly 1088 bytes)
 * @param privateKey - The private key handle for decapsulation
 * @returns A Promise resolving to the shared secret (32 bytes)
 * @throws QError if key is invalid, not a KEM key, or ciphertext has wrong length
 */
export async function decapsulate(
  ciphertext: Uint8Array,
  privateKey: PrivateKey<'kem'>
): Promise<Uint8Array> {
  // Verify the key is a valid PrivateKeyHandle for KEM
  if (!(privateKey instanceof PrivateKeyHandle)) {
    throw QError.invalidKey('Invalid or forged private key handle');
  }
  privateKey.verify('kem', PrivateKeyHandle.brand);

  const validated = snapshot(validateBytes(ciphertext, 'Ciphertext', ML_KEM_768_CIPHERTEXT_LENGTH));

  if (validated.byteLength !== ML_KEM_768_CIPHERTEXT_LENGTH) {
    throw QError.invalidInput(`Ciphertext must be exactly ${ML_KEM_768_CIPHERTEXT_LENGTH} bytes`);
  }

  const secret = await native.decapsulate(validated, privateKey.key);

  if (secret.byteLength !== ML_KEM_768_SECRET_LENGTH) {
    throw QError.cryptoFailed(
      `Unexpected secret length: ${secret.byteLength}, expected ${ML_KEM_768_SECRET_LENGTH}`
    );
  }

  return snapshot(secret);
}
