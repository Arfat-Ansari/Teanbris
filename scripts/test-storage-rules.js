const fs = require('fs');
const path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('../functions/node_modules/@firebase/rules-unit-testing');
const { ref, uploadBytes, getBytes } = require('../functions/node_modules/firebase/storage');

async function main() {
  const root = path.resolve(__dirname, '..');
  const testEnv = await initializeTestEnvironment({
    projectId: 'teanbris-studio',
    storage: { rules: fs.readFileSync(path.join(root, 'storage.rules'), 'utf8') }
  });
  const owner = testEnv.authenticatedContext('user-1', { email: 'user@example.com' }).storage();
  const stranger = testEnv.authenticatedContext('user-2', { email: 'other@example.com' }).storage();
  const admin = testEnv.authenticatedContext('admin-1', { email: 'official@teanbrisstudio.in' }).storage();

  try {
    const validRef = ref(owner, 'user-uploads/user-1/profile-cvs/test.pdf');
    await assertSucceeds(uploadBytes(validRef, new Uint8Array([0x25, 0x50, 0x44, 0x46]), { contentType: 'application/pdf' }));
    await assertSucceeds(getBytes(validRef));
    await assertFails(getBytes(ref(stranger, 'user-uploads/user-1/profile-cvs/test.pdf')));
    await assertSucceeds(getBytes(ref(admin, 'user-uploads/user-1/profile-cvs/test.pdf')));
    await assertFails(uploadBytes(ref(owner, 'user-uploads/user-1/general/test.html'), new Uint8Array([1]), { contentType: 'text/html' }));
    await assertFails(uploadBytes(ref(stranger, 'user-uploads/user-1/general/test.pdf'), new Uint8Array([1]), { contentType: 'application/pdf' }));

    // Private vendor-proofs and payout-proofs (owner + admin only)
    const vendorProofRef = ref(owner, 'vendor-proofs/user-1/kyc.pdf');
    await assertSucceeds(uploadBytes(vendorProofRef, new Uint8Array([0x25, 0x50, 0x44, 0x46]), { contentType: 'application/pdf' }));
    await assertFails(getBytes(ref(stranger, 'vendor-proofs/user-1/kyc.pdf')));
    await assertSucceeds(getBytes(ref(admin, 'vendor-proofs/user-1/kyc.pdf')));

    const payoutProofRef = ref(owner, 'payout-proofs/user-1/receipt.png');
    await assertSucceeds(uploadBytes(payoutProofRef, new Uint8Array([0x89, 0x50, 0x4e, 0x47]), { contentType: 'image/png' }));
    await assertFails(getBytes(ref(stranger, 'payout-proofs/user-1/receipt.png')));
    await assertSucceeds(getBytes(ref(admin, 'payout-proofs/user-1/receipt.png')));

    console.log('Storage rules workflow checks passed.');
  } finally {
    await testEnv.cleanup();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
