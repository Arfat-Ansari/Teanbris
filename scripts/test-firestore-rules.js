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

    // --- Vendor Operations OS Rules Verification ---
    const vendor = testEnv.authenticatedContext('vendor-1', { email: 'partner@example.com' }).firestore();
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'users', 'vendor-1'), {
        uid: 'vendor-1', email: 'partner@example.com', role: 'vendor',
        vendorStatus: 'approved', suspended: false, publicId: 'VEN-TNB-0001'
      });
      await setDoc(doc(context.firestore(), 'users', 'unapproved-1'), {
        uid: 'unapproved-1', email: 'pending@example.com', role: 'vendor',
        vendorStatus: 'pending', suspended: false
      });
      await setDoc(doc(context.firestore(), 'assignments', 'assign-1'), {
        userId: 'user-1', vendorUid: 'vendor-1', projectId: 'lBpzydH2qehXGKxg8FlM',
        participantCode: 'PR-SP-001', status: 'assigned', archived: false
      });
      await setDoc(doc(context.firestore(), 'projectReports', 'lBpzydH2qehXGKxg8FlM'), {
        rows: [{ email: 'private@example.com' }]
      });
      await setDoc(doc(context.firestore(), 'walletAccounts', 'user-1_INR'), {
        userId: 'user-1', currency: 'INR', available: 500, pending: 0
      });
      await setDoc(doc(context.firestore(), 'walletLedger', 'inv_1'), {
        userId: 'user-1', currency: 'INR', amount: 500, type: 'invoice_approved'
      });
    });

    // Contributor cannot self-elevate vendorStatus or isAdmin
    await assertFails(updateDoc(doc(owner, 'users', 'user-1'), { vendorStatus: 'approved' }));
    await assertFails(updateDoc(doc(owner, 'users', 'user-1'), { isAdmin: true }));
    await assertSucceeds(setDoc(doc(owner, 'users', 'user-1'), {
      name: 'Safe User', email: 'user@example.com', role: 'contributor'
    }, { merge: true }));

    // Payout profiles: strict owner/admin read & exact 10-key allowlist
    await assertSucceeds(setDoc(doc(owner, 'payoutProfiles', 'user-1'), {
      accountHolderName: 'Test User',
      accountNumber: '123456789012',
      accountLast4: '9012',
      ifscOrSwift: 'HDFC0001234',
      branchName: 'Delhi',
      payoutMethod: 'Bank Transfer',
      taxId: '',
      mobileNumber: '+919999999999',
      currency: 'INR',
      updatedAt: new Date()
    }));
    await assertFails(getDoc(doc(stranger, 'payoutProfiles', 'user-1')));
    await assertFails(getDoc(doc(vendor, 'payoutProfiles', 'user-1')));
    await assertSucceeds(getDoc(doc(admin, 'payoutProfiles', 'user-1')));

    // Assignments: participant + approved vendor read, unapproved vendor & stranger denied
    await assertSucceeds(getDoc(doc(owner, 'assignments', 'assign-1')));
    await assertSucceeds(getDoc(doc(vendor, 'assignments', 'assign-1')));
    await assertFails(getDoc(doc(stranger, 'assignments', 'assign-1')));
    const unapprovedVendor = testEnv.authenticatedContext('unapproved-1', { email: 'pending@example.com' }).firestore();
    await assertFails(getDoc(doc(unapprovedVendor, 'assignments', 'assign-1')));

    // Project reports: admin only (fixes Yugmai PII leak)
    await assertFails(getDoc(doc(owner, 'projectReports', 'lBpzydH2qehXGKxg8FlM')));
    await assertFails(getDoc(doc(vendor, 'projectReports', 'lBpzydH2qehXGKxg8FlM')));
    await assertSucceeds(getDoc(doc(admin, 'projectReports', 'lBpzydH2qehXGKxg8FlM')));

    // Wallets & immutable ledger
    await assertSucceeds(getDoc(doc(owner, 'walletAccounts', 'user-1_INR')));
    await assertFails(getDoc(doc(stranger, 'walletAccounts', 'user-1_INR')));
    await assertFails(setDoc(doc(owner, 'walletAccounts', 'user-1_INR'), { available: 999999 }, { merge: true }));
    await assertFails(updateDoc(doc(admin, 'walletLedger', 'inv_1'), { amount: 999999 }));

    // Audit logs & system counters: admin only
    await assertFails(setDoc(doc(owner, 'system', 'counters'), { lastVenSeq: 999 }));
    await assertFails(getDoc(doc(owner, 'auditLogs', 'log-1')));
    await assertSucceeds(setDoc(doc(admin, 'auditLogs', 'log-1'), {
      actorUid: 'admin-1', action: 'TEST_ACTION', entityType: 'test', entityId: '1', createdAt: new Date()
    }));
    await assertFails(updateDoc(doc(admin, 'auditLogs', 'log-1'), { action: 'TAMPERED' }));

    console.log('Firestore rules workflow checks passed.');
  } finally {
    await testEnv.cleanup();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
