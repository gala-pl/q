// Example: Post-quantum signing with ML-DSA-65
// Run with: bun examples/signing.ts

import { q } from '../src/index.js';

async function main() {
  console.log('=== q ML-DSA-65 Signing Example ===\n');

  // Check runtime support
  try {
    await q.keys.signing();
  } catch (err) {
    if (err.code === 'UNSUPPORTED_RUNTIME') {
      console.log('⚠️  ML-DSA-65 not supported in this runtime');
      console.log('   Requires Node.js 24+ with OpenSSL 3.2+');
      return;
    }
    throw err;
  }

  // Generate a signing key pair
  console.log('Generating ML-DSA-65 key pair...');
  const keys = await q.keys.signing();
  console.log('✓ Key pair generated');
  console.log(`  Public key:  ${keys.publicKey.algorithm}, ${keys.publicKey.size} bits`);
  console.log(`  Private key: ${keys.privateKey.algorithm}, ${keys.privateKey.size} bits`);

  // Sign a message
  const message = 'Hello, post-quantum world!';
  console.log(`\nSigning message: "${message}"`);
  const signature = await q.sign(message, keys.privateKey);
  console.log(`✓ Signature created (${signature.length} bytes)`);

  // Verify the signature
  const valid = await q.verify(message, signature, keys.publicKey);
  console.log(`✓ Verification: ${valid ? 'VALID' : 'INVALID'}`);

  // Test with wrong message
  const wrongMessage = 'Hello, classical world!';
  const wrongValid = await q.verify(wrongMessage, signature, keys.publicKey);
  console.log(`✓ Wrong message verification: ${wrongValid ? 'VALID' : 'INVALID'} (expected INVALID)`);

  // Export/import keys
  console.log('\n--- Key Export/Import ---');
  const publicKeyDer = q.keys.exportPublic(keys.publicKey);
  const privateKeyDer = q.keys.exportPrivate(keys.privateKey);
  console.log(`Public key DER:  ${publicKeyDer.length} bytes`);
  console.log(`Private key DER: ${privateKeyDer.length} bytes (UNENCRYPTED - protect at rest!)`);

  // Re-import and verify
  const importedPub = q.keys.importPublic('signing', publicKeyDer);
  const importedPriv = q.keys.importPrivate('signing', privateKeyDer);
  const reSigned = await q.sign(message, importedPriv);
  const reVerified = await q.verify(message, reSigned, importedPub);
  console.log(`✓ Round-trip import/export: ${reVerified ? 'SUCCESS' : 'FAILED'}`);

  console.log('\n=== Example complete ===');
}

main().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});