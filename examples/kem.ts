// Example: Post-quantum key encapsulation with ML-KEM-768
// Run with: bun examples/kem.ts

import { q } from '../src/index.js';

async function main() {
  console.log('=== q ML-KEM-768 Key Encapsulation Example ===\n');

  // Check runtime support
  try {
    await q.keys.kem();
  } catch (err) {
    if (err.code === 'UNSUPPORTED_RUNTIME') {
      console.log('⚠️  ML-KEM-768 not supported in this runtime');
      console.log('   Requires Node.js 24+ with OpenSSL 3.2+');
      return;
    }
    throw err;
  }

  // Generate a KEM key pair
  console.log('Generating ML-KEM-768 key pair...');
  const keys = await q.keys.kem();
  console.log('✓ Key pair generated');
  console.log(`  Public key:  ${keys.publicKey.algorithm}, ${keys.publicKey.size} bits`);
  console.log(`  Private key: ${keys.privateKey.algorithm}, ${keys.privateKey.size} bits`);

  // Encapsulate (sender side)
  console.log('\nEncapsulating shared secret...');
  const { ciphertext, secret } = await q.encapsulate(keys.publicKey);
  console.log(`✓ Ciphertext: ${ciphertext.length} bytes (expected 1088)`);
  console.log(`✓ Shared secret: ${secret.length} bytes (expected 32)`);

  // Decapsulate (receiver side)
  console.log('\nDecapsulating shared secret...');
  const recovered = await q.decapsulate(ciphertext, keys.privateKey);
  console.log(`✓ Recovered secret: ${recovered.length} bytes`);

  // Verify secrets match
  const secretsMatch = q.equalBytes?.(secret, recovered) ?? 
    secret.every((b, i) => b === recovered[i]);
  console.log(`✓ Secrets match: ${secretsMatch ? 'YES' : 'NO'}`);

  // Demonstrate fresh encapsulation
  console.log('\n--- Fresh Encapsulation (Implicit Rejection) ---');
  const { ciphertext: ct2, secret: secret2 } = await q.encapsulate(keys.publicKey);
  const recovered2 = await q.decapsulate(ct2, keys.privateKey);
  const match2 = secret2.every((b, i) => b === recovered2[i]);
  console.log(`✓ Second encapsulation matches: ${match2 ? 'YES' : 'NO'}`);
  console.log(`✓ Different ciphertexts: ${!ciphertext.every((b, i) => b === ct2[i]) ? 'YES' : 'NO'}`);
  console.log(`✓ Different secrets: ${!secret.every((b, i) => b === secret2[i]) ? 'YES' : 'NO'}`);

  // Test modified ciphertext (implicit rejection)
  console.log('\n--- Modified Ciphertext (Implicit Rejection) ---');
  const modifiedCt = new Uint8Array(ciphertext);
  modifiedCt[0] ^= 0xFF; // Flip first byte
  const recoveredModified = await q.decapsulate(modifiedCt, keys.privateKey);
  const modifiedMatches = secret.every((b, i) => b === recoveredModified[i]);
  console.log(`✓ Modified ciphertext produces different secret: ${!modifiedMatches ? 'YES (correct)' : 'NO'}`);
  console.log(`  (ML-KEM implicit rejection: no error, just different secret)`);

  // Export/import keys
  console.log('\n--- Key Export/Import ---');
  const publicKeyDer = q.keys.exportPublic(keys.publicKey);
  const privateKeyDer = q.keys.exportPrivate(keys.privateKey);
  console.log(`Public key DER:  ${publicKeyDer.length} bytes`);
  console.log(`Private key DER: ${privateKeyDer.length} bytes (UNENCRYPTED - protect at rest!)`);

  // Re-import and test
  const importedPub = q.keys.importPublic('kem', publicKeyDer);
  const importedPriv = q.keys.importPrivate('kem', privateKeyDer);
  const { ciphertext: ct3, secret: secret3 } = await q.encapsulate(importedPub);
  const recovered3 = await q.decapsulate(ct3, importedPriv);
  const match3 = secret3.every((b, i) => b === recovered3[i]);
  console.log(`✓ Round-trip import/export: ${match3 ? 'SUCCESS' : 'FAILED'}`);

  console.log('\n=== Example complete ===');
  console.log('\n⚠️  Important: Never log shared secrets in production!');
  console.log('   Use them directly for key derivation or symmetric encryption.');
}

main().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});