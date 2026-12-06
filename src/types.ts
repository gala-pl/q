// Public type definitions

export type Bytes = Uint8Array;
export type Message = string | Bytes;
export type KeyPurpose = 'signing' | 'kem' | 'encryption';

/**
 * Base interface for key handles with purpose branding.
 * Uses structural typing to allow both branded objects and class instances.
 * The purpose and kind are accessed via the __brand property.
 */
export interface KeyHandle<P extends KeyPurpose, K extends 'public' | 'private'> {
  /** The algorithm name (e.g., 'ml-dsa-65', 'ml-kem-768'). */
  readonly algorithm: string;

  /** The key size in bits. */
  readonly size: number;

  /** Internal brand for runtime verification. */
  readonly __brand: { purpose: P; kind: K };
}

/** Public key handle with purpose P. */
export type PublicKey<P extends KeyPurpose> = KeyHandle<P, 'public'>;

/** Private key handle with purpose P. */
export type PrivateKey<P extends KeyPurpose> = KeyHandle<P, 'private'>;

/** Key pair for a specific purpose. */
export type KeyPair<P extends KeyPurpose> = {
  readonly publicKey: PublicKey<P>;
  readonly privateKey: PrivateKey<P>;
};
