/**
 * Key management for q cryptography library.
 *
 * Provides opaque key handles that encapsulate native KeyObject instances.
 * Handles enforce key purpose (signing/kem/encryption) and visibility (public/private)
 * at runtime through private fields and brand symbols.
 */

import { QError } from './errors.js';
import { validateDer, snapshot } from './bytes.js';
import type { PublicKey, PrivateKey, KeyPair, KeyPurpose } from './types.js';
import type { KeyObject } from './native.js';
import * as native from './native.js';

/**
 * Internal brand symbols for runtime type enforcement.
 * These are not exposed publicly and cannot be forged by users.
 */
const PublicKeyBrand = Symbol('q.publicKey');
const PrivateKeyBrand = Symbol('q.privateKey');

/**
 * Supported key purposes with their corresponding native algorithms.
 */
const PURPOSE_ALGORITHM: Readonly<Record<KeyPurpose, string>> = {
  signing: 'ml-dsa-65',
  kem: 'ml-kem-768',
  encryption: 'ml-kem-768',
} as const;

/**
 * Base class for opaque key handles.
 * Uses private fields to encapsulate the native KeyObject.
 */
abstract class KeyHandle {
  /** The encapsulated native key object. */
  #key: KeyObject;

  /** The key purpose (signing, kem, or encryption). */
  #purpose: KeyPurpose;

  /** The key algorithm name. */
  #algorithm: string;

  /** The key size in bits. */
  #size: number;

  /** The brand symbol for runtime verification. */
  #brand: symbol;

  /**
   * Creates a new key handle.
   * @param key - The native KeyObject to encapsulate
   * @param purpose - The key purpose
   * @param algorithm - The algorithm name
   * @param size - The key size in bits
   * @param brand - The brand symbol (PublicKeyBrand or PrivateKeyBrand)
   */
  protected constructor(
    key: KeyObject,
    purpose: KeyPurpose,
    algorithm: string,
    size: number,
    brand: symbol
  ) {
    this.#key = key;
    this.#purpose = purpose;
    this.#algorithm = algorithm;
    this.#size = size;
    this.#brand = brand;
  }

  /** Returns the encapsulated native key object. */
  get key(): KeyObject {
    return this.#key;
  }

  /** Returns the key purpose. */
  get purpose(): KeyPurpose {
    return this.#purpose;
  }

  /** Returns the algorithm name. */
  get algorithm(): string {
    return this.#algorithm;
  }

  /** Returns the key size in bits. */
  get size(): number {
    return this.#size;
  }

  /** Returns the brand symbol for verification. */
  get brand(): symbol {
    return this.#brand;
  }

  /**
   * Verifies this handle has the expected purpose and kind.
   * @param expectedPurpose - The expected key purpose
   * @param expectedBrand - The expected brand symbol
   * @throws QError if verification fails
   */
  verify(expectedPurpose: KeyPurpose, expectedBrand: symbol): void {
    if (this.#purpose !== expectedPurpose || this.#brand !== expectedBrand) {
      throw QError.invalidKey(
        `Expected ${expectedBrand === PublicKeyBrand ? 'public' : 'private'} key for ${expectedPurpose}`
      );
    }
  }
}

/**
 * Opaque public key handle for a specific purpose.
 * Encapsulates a native public KeyObject with purpose enforcement.
 * @typeParam P - The key purpose ('signing' | 'kem' | 'encryption')
 */
export class PublicKeyHandle<P extends KeyPurpose = KeyPurpose> extends KeyHandle {
  /** The brand symbol for public keys. */
  static readonly brand = PublicKeyBrand;

  /** @internal */
  readonly __brand: { purpose: P; kind: 'public' };

  /**
   * Creates a new public key handle.
   * @param key - The native public KeyObject
   * @param purpose - The key purpose
   * @param algorithm - The algorithm name
   * @param size - The key size in bits
   */
  constructor(key: KeyObject, purpose: P, algorithm: string, size: number) {
    super(key, purpose, algorithm, size, PublicKeyBrand);
    this.__brand = { purpose, kind: 'public' };
  }
}

/**
 * Opaque private key handle for a specific purpose.
 * Encapsulates a native private KeyObject with purpose enforcement.
 * @typeParam P - The key purpose ('signing' | 'kem' | 'encryption')
 */
export class PrivateKeyHandle<P extends KeyPurpose = KeyPurpose> extends KeyHandle {
  /** The brand symbol for private keys. */
  static readonly brand = PrivateKeyBrand;

  /** @internal */
  readonly __brand: { purpose: P; kind: 'private' };

  /**
   * Creates a new private key handle.
   * @param key - The native private KeyObject
   * @param purpose - The key purpose
   * @param algorithm - The algorithm name
   * @param size - The key size in bits
   */
  constructor(key: KeyObject, purpose: P, algorithm: string, size: number) {
    super(key, purpose, algorithm, size, PrivateKeyBrand);
    this.__brand = { purpose, kind: 'private' };
  }
}

/**
 * Creates a public key handle from a native KeyObject.
 * @param key - The native public KeyObject
 * @param purpose - The key purpose
 * @returns A new PublicKeyHandle instance
 */
function createPublicKeyHandle<P extends KeyPurpose>(
  key: KeyObject,
  purpose: P
): PublicKeyHandle<P> {
  const details = native.getKeyDetails(key);
  return new PublicKeyHandle(key, purpose, details.algorithm, details.size);
}

/**
 * Creates a private key handle from a native KeyObject.
 * @param key - The native private KeyObject
 * @param purpose - The key purpose
 * @returns A new PrivateKeyHandle instance
 */
function createPrivateKeyHandle<P extends KeyPurpose>(
  key: KeyObject,
  purpose: P
): PrivateKeyHandle<P> {
  const details = native.getKeyDetails(key);
  return new PrivateKeyHandle(key, purpose, details.algorithm, details.size);
}

/**
 * Generates a new ML-DSA-65 signing key pair.
 * @returns A Promise resolving to a KeyPair containing public and private handles
 * @throws QError if key generation fails or runtime lacks ML-DSA-65 support
 */
export async function generateSigningKeyPair(): Promise<KeyPair<'signing'>> {
  const { publicKey, privateKey } = await native.generateSigningKeyPair();
  return {
    publicKey: createPublicKeyHandle(publicKey, 'signing'),
    privateKey: createPrivateKeyHandle(privateKey, 'signing'),
  };
}

/**
 * Generates a new ML-KEM-768 key encapsulation key pair.
 * @returns A Promise resolving to a KeyPair containing public and private handles
 * @throws QError if key generation fails or runtime lacks ML-KEM-768 support
 */
export async function generateKemKeyPair(): Promise<KeyPair<'kem'>> {
  const { publicKey, privateKey } = await native.generateKemKeyPair();
  return {
    publicKey: createPublicKeyHandle(publicKey, 'kem'),
    privateKey: createPrivateKeyHandle(privateKey, 'kem'),
  };
}

/**
 * Imports a public key from DER-encoded SPKI format.
 * @param purpose - The intended key purpose (signing, kem, or encryption)
 * @param der - DER-encoded public key (SPKI format)
 * @returns A PublicKeyHandle for the imported key
 * @throws QError if DER is invalid, oversized, or key purpose mismatches
 */
export function importPublicKey<P extends KeyPurpose>(purpose: P, der: Uint8Array): PublicKey<P> {
  const validated = snapshot(validateDer(der, 'Public key DER'));
  const key = native.importPublicKey(purpose, validated);

  // Verify the imported key matches the expected algorithm for the purpose
  const expectedAlgorithm = PURPOSE_ALGORITHM[purpose];
  const details = native.getKeyDetails(key);

  if (details.algorithm !== expectedAlgorithm) {
    throw QError.invalidFormat(
      `Imported public key algorithm (${details.algorithm}) does not match expected ${expectedAlgorithm} for ${purpose}`
    );
  }

  return createPublicKeyHandle(key, purpose);
}

/**
 * Imports a private key from DER-encoded PKCS#8 format.
 * @param purpose - The intended key purpose (signing, kem, or encryption)
 * @param der - DER-encoded private key (PKCS#8 format)
 * @returns A PrivateKeyHandle for the imported key
 * @throws QError if DER is invalid, oversized, or key purpose mismatches
 */
export function importPrivateKey<P extends KeyPurpose>(purpose: P, der: Uint8Array): PrivateKey<P> {
  const validated = snapshot(validateDer(der, 'Private key DER'));
  const key = native.importPrivateKey(purpose, validated);

  // Verify the imported key matches the expected algorithm for the purpose
  const expectedAlgorithm = PURPOSE_ALGORITHM[purpose];
  const details = native.getKeyDetails(key);

  if (details.algorithm !== expectedAlgorithm) {
    throw QError.invalidFormat(
      `Imported private key algorithm (${details.algorithm}) does not match expected ${expectedAlgorithm} for ${purpose}`
    );
  }

  return createPrivateKeyHandle(key, purpose);
}

/**
 * Exports a public key to DER-encoded SPKI format.
 * @param handle - The public key handle to export
 * @returns DER-encoded public key (SPKI format)
 * @throws QError if handle is invalid, forged, or not a public key
 */
export function exportPublicKey<P extends KeyPurpose>(handle: PublicKey<P>): Uint8Array {
  // Verify the handle is a valid PublicKeyHandle with correct purpose
  if (!(handle instanceof PublicKeyHandle)) {
    throw QError.invalidKey('Invalid or forged public key handle');
  }
  handle.verify(handle.purpose, PublicKeyBrand);

  return native.exportPublicKey(handle.key);
}

/**
 * Exports a private key to DER-encoded PKCS#8 format.
 * @param handle - The private key handle to export
 * @returns DER-encoded private key (PKCS#8 format, unencrypted)
 * @throws QError if handle is invalid, forged, or not a private key
 * @security The returned bytes are sensitive private key material.
 *           Caller must protect them appropriately (encrypt at rest, zeroize after use).
 */
export function exportPrivateKey<P extends KeyPurpose>(handle: PrivateKey<P>): Uint8Array {
  // Verify the handle is a valid PrivateKeyHandle with correct purpose
  if (!(handle instanceof PrivateKeyHandle)) {
    throw QError.invalidKey('Invalid or forged private key handle');
  }
  handle.verify(handle.purpose, PrivateKeyBrand);

  return native.exportPrivateKey(handle.key);
}

/**
 * Type guard to check if a value is a valid PublicKeyHandle.
 * @param value - The value to check
 * @returns true if value is a valid PublicKeyHandle
 */
export function isPublicKeyHandle(value: unknown): value is PublicKeyHandle {
  return value instanceof PublicKeyHandle;
}

/**
 * Type guard to check if a value is a valid PrivateKeyHandle.
 * @param value - The value to check
 * @returns true if value is a valid PrivateKeyHandle
 */
export function isPrivateKeyHandle(value: unknown): value is PrivateKeyHandle {
  return value instanceof PrivateKeyHandle;
}
