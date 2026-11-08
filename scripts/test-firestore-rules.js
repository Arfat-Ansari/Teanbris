const fs = require('fs');
const path = require('path');
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails
} = require('../functions/node_modules/@firebase/rules-unit-testing');
const {
  doc,
  getDoc,
  setDoc,
  updateDoc
} = require('../functions/node_modules/firebase/firestore');

async function main() {
  const root = path.resolve(__dirname, '..');
  const testEnv = await initializeTestEnvironment({
    projectId: 'teanbris-studio',
    firestore: { rules: fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8') }
  });

  const admin = testEnv.authenticatedContext('admin-1', { email: 'official@teanbrisstudio.in' }).firestore();
  const owner = testEnv.authenticatedContext('user-1', { email: 'user@example.com' }).firestore();
  const stranger = testEnv.authenticatedContext('user-2', { email: 'other@example.com' }).firestore();
  const publicDb = testEnv.unauthenticatedContext().firestore();

  try {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'participations', 'part-1'), {
        userId: 'user-1', projectId: 'project-1', status: 'interest', step: 1,
        invoiceEligible: false
      });
    });

    await assertSucceeds(updateDoc(doc(owner, 'participations', 'part-1'), {
      ndaAcceptedAt: new Date(),
      ndaAcceptedName: 'Test User',
      ndaAcceptedRole: 'Contributor',
      ndaVersion: '2026.11',
      ndaUrl: 'http://localhost/project-agreement',
      ndaLink: 'http://localhost/project-agreement',
      status: 'in-progress',
      step: 3
    }));
    await assertFails(updateDoc(doc(owner, 'participations', 'part-1'), { invoiceEligible: true }));
    await assertFails(setDoc(doc(owner, 'invoices', 'part-1'), {
      userId: 'user-1', participationId: 'part-1', status: 'submitted'
    }));
    await assertSucceeds(updateDoc(doc(admin, 'participations', 'part-1'), { invoiceEligible: true }));
    await assertSucceeds(setDoc(doc(owner, 'invoices', 'part-1'), {
      userId: 'user-1', participationId: 'part-1', projectId: 'project-1',
      status: 'submitted', amount: 1000
    }));
    await assertFails(getDoc(doc(stranger, 'invoices', 'part-1')));

    await assertSucceeds(setDoc(doc(admin, 'notifications', 'notice-1'), {
      targetUserId: 'all', title: 'Project update', message: 'Ready'
    }));
    await assertSucceeds(getDoc(doc(owner, 'notifications', 'notice-1')));

    await assertSucceeds(setDoc(doc(publicDb, 'contact-submissions', 'contact-1'), {
      name: 'Test User',
      email: 'test@example.com',
      phone: '',
      service: 'Data Collection',
      message: 'A sufficiently detailed project message.',
      submittedAt: new Date(),
      source: 'website-contact-form',
      status: 'new',
      deliveryStatus: 'stored-client-fallback'
    }));
    await assertFails(setDoc(doc(publicDb, 'contact-submissions', 'contact-spam'), {
      name: 'X', email: 'not-an-email', message: 'short'
    }));
    await assertFails(getDoc(doc(publicDb, 'contact-submissions', 'contact-1')));

    await assertSucceeds(setDoc(doc(publicDb, 'system-health-logs', 'health-1'), {
      type: 'performance',
      message: 'Page loaded in 1200ms',
      severity: 'info',
      page: '/',
      url: 'https://teanbrisstudio.in/',
      userAgent: 'test-agent',
      screenSize: '1440x900',
      timeOnPage: 2,
      details: {},
      timestamp: new Date(),
      clientTimestamp: new Date().toISOString()
    }));
    await assertFails(setDoc(doc(publicDb, 'system-health-logs', 'health-invalid'), {
      type: 'performance', message: 'x', severity: 'invalid'
    }));
    await assertFails(setDoc(doc(publicDb, 'ai-health-reports', 'ai-public'), {
      summary: 'Public write must fail'
    }));
    await assertSucceeds(setDoc(doc(admin, 'ai-health-reports', 'ai-admin'), {
      summary: 'Admin write succeeds'
    }));

    console.log('Firestore rules workflow checks passed.');
  } finally {
    await testEnv.cleanup();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
