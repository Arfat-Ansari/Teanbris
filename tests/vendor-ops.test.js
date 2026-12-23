const test = require('node:test');
const assert = require('node:assert/strict');
const {
    normalizeCurrency,
    roundMoney,
    formatSerialId,
    formatUserPublicId,
    formatParticipantCode,
    maskAccountNumber,
    isProtectedAdmin,
    resolveVendorDecision,
    validatePartnerIntake,
    computeInvoiceSettlement,
    validateBankDetailsInput,
    validateVendorApplicationInput,
    validateWithdrawalInput,
    sanitizeQcVerdict,
    filterReportRowsForCaller,
    createVendorOpsService
} = require('../functions/vendor-ops');

function createFakeDb(seed = {}) {
    const store = new Map();
    for (const [col, docs] of Object.entries(seed)) {
        for (const [id, data] of Object.entries(docs)) {
            store.set(`${col}/${id}`, structuredClone(data));
        }
    }
    let autoSeq = 0;

    function makeRef(path) {
        return {
            path,
            id: path.split('/').pop(),
            async get() {
                const exists = store.has(path);
                return {
                    id: path.split('/').pop(),
                    exists,
                    data: () => (exists ? structuredClone(store.get(path)) : undefined)
                };
            },
            async set(data, options = {}) {
                const prev = options.merge && store.has(path) ? store.get(path) : {};
                store.set(path, { ...prev, ...structuredClone(data) });
            }
        };
    }

    const db = {
        _store: store,
        collection(col) {
            return {
                doc(id) {
                    return makeRef(`${col}/${id}`);
                },
                async add(data) {
                    autoSeq += 1;
                    const id = `auto_${autoSeq}`;
                    store.set(`${col}/${id}`, structuredClone(data));
                    return makeRef(`${col}/${id}`);
                },
                where(field, op, value) {
                    return {
                        limit() {
                            return {
                                async get() {
                                    const docs = [];
                                    for (const [path, data] of store.entries()) {
                                        if (!path.startsWith(`${col}/`)) continue;
                                        if (op === '==' && data[field] === value) {
                                            docs.push({
                                                id: path.split('/').pop(),
                                                data: () => structuredClone(data)
                                            });
                                        }
                                    }
                                    return { empty: docs.length === 0, docs };
                                }
                            };
                        }
                    };
                }
            };
        },
        async runTransaction(fn) {
            const tx = {
                get: (ref) => ref.get(),
                set: (ref, data, options) => {
                    const prev = options?.merge && store.has(ref.path) ? store.get(ref.path) : {};
                    store.set(ref.path, { ...prev, ...structuredClone(data) });
                }
            };
            return fn(tx);
        }
    };
    const FieldValue = { serverTimestamp: () => 'SERVER_TS' };
    return { db, FieldValue };
}

test('serial ID formatting produces stable zero-padded public IDs', () => {
    assert.equal(formatSerialId('ind-tnb', 7, 4), 'IND-TNB-0007');
    assert.equal(formatUserPublicId(false, 12), 'IND-TNB-0012');
    assert.equal(formatUserPublicId(true, 3), 'VEN-TNB-0003');
    assert.equal(formatParticipantCode('pr-sp', 4), 'PR-SP-004');
});

test('currency normalization and money rounding avoid float drift', () => {
    assert.equal(normalizeCurrency(' inr '), 'INR');
    assert.equal(normalizeCurrency('usd'), 'USD');
    assert.equal(normalizeCurrency('XYZ'), null);
    assert.equal(roundMoney(0.1 + 0.2), 0.3);
    assert.equal(roundMoney(100.005), 100.01);
});

test('maskAccountNumber hides prefix and reveals last 4 digits only', () => {
    assert.equal(maskAccountNumber('123456789012'), '••••••••9012');
    assert.equal(maskAccountNumber('1234'), '••••');
    assert.equal(maskAccountNumber(''), '');
});

test('resolveVendorDecision never demotes admin or official owner accounts', () => {
    assert.equal(isProtectedAdmin({ role: 'admin' }), true);
    assert.equal(isProtectedAdmin({ role: 'individual', email: 'official@teanbrisstudio.in' }), true);

    const rejectedAdmin = resolveVendorDecision({ role: 'super_admin', email: 'admin@example.com' }, 'rejected');
    assert.equal(rejectedAdmin.nextRole, 'super_admin');
    assert.equal(rejectedAdmin.needsIndividualId, false);

    const removedOfficial = resolveVendorDecision({ role: 'vendor', email: 'official@teanbrisstudio.in' }, 'removed');
    assert.equal(removedOfficial.nextRole, 'vendor');

    const approvedUser = resolveVendorDecision({ role: 'individual', email: 'v@example.com', publicId: 'IND-TNB-0001' }, 'approved');
    assert.equal(approvedUser.nextRole, 'vendor');
    assert.equal(approvedUser.needsVendorId, true);

    const removedVendor = resolveVendorDecision({ role: 'vendor', email: 'v@example.com', publicId: 'VEN-TNB-0001' }, 'removed');
    assert.equal(removedVendor.nextRole, 'individual');
});

test('validatePartnerIntake blocks unapproved vendors and preserves admin role', () => {
    const unapproved = validatePartnerIntake({
        vendorData: { role: 'vendor', vendorStatus: 'pending' },
        projectData: { status: 'open' },
        callerUserData: { role: 'individual' }
    });
    assert.equal(unapproved.ok, false);
    assert.equal(unapproved.status, 403);

    const closedProject = validatePartnerIntake({
        vendorData: { role: 'vendor', vendorStatus: 'approved' },
        projectData: { status: 'closed' },
        callerUserData: { role: 'individual' }
    });
    assert.equal(closedProject.ok, false);

    const adminCaller = validatePartnerIntake({
        vendorData: { role: 'vendor', vendorStatus: 'approved' },
        projectData: { status: 'live' },
        callerUserData: { role: 'super_admin', email: 'official@teanbrisstudio.in' }
    });
    assert.equal(adminCaller.ok, true);
    assert.equal(adminCaller.safeRole, 'super_admin');

    const regularCaller = validatePartnerIntake({
        vendorData: { role: 'vendor', vendorStatus: 'approved' },
        projectData: { status: 'open' },
        callerUserData: { role: 'individual', email: 'speaker@example.com' }
    });
    assert.equal(regularCaller.ok, true);
    assert.equal(regularCaller.safeRole, 'contributor');
});

test('computeInvoiceSettlement prevents currency mixing, double credit, and negative holds', () => {
    assert.throws(() => computeInvoiceSettlement({
        invoice: { status: 'pending', currency: 'USD', claimedAmount: 500 },
        decision: 'approved',
        walletCurrency: 'INR'
    }), /Currency mismatch/);

    const partial = computeInvoiceSettlement({
        invoice: { status: 'pending', currency: 'INR', claimedAmount: 1000 },
        decision: 'approved',
        approvedAmount: 750,
        walletCurrency: 'INR'
    });
    assert.equal(partial.shouldCredit, true);
    assert.equal(partial.creditAmount, 750);
    assert.equal(partial.pendingDelta, 250);
    assert.equal(partial.nextStatus, 'partial');

    const duplicate = computeInvoiceSettlement({
        invoice: { status: 'approved', currency: 'INR', claimedAmount: 1000, walletCredited: true },
        decision: 'paid',
        walletCurrency: 'INR'
    });
    assert.equal(duplicate.shouldCredit, false);
    assert.equal(duplicate.creditAmount, 0);

    assert.throws(() => computeInvoiceSettlement({
        invoice: { status: 'approved', currency: 'INR', claimedAmount: 1000, walletCredited: true },
        decision: 'voided',
        walletCurrency: 'INR'
    }), /reversing adjustment/);
});

test('validateBankDetailsInput validates IFSC/SWIFT and masks account number', () => {
    const valid = validateBankDetailsInput({
        accountHolderName: 'Asha Verma',
        accountNumber: '1234 5678 9012',
        ifscOrSwift: 'hdfc0001234',
        branchName: 'Connaught Place',
        currency: 'inr'
    });
    assert.equal(valid.ifscOrSwift, 'HDFC0001234');
    assert.equal(valid.accountLast4, '9012');
    assert.equal(valid.maskedAccount, '••••••••9012');
    assert.equal(valid.currency, 'INR');

    assert.throws(() => validateBankDetailsInput({
        accountHolderName: 'Asha',
        accountNumber: '12',
        ifscOrSwift: 'BAD'
    }), /6–34/);
});

test('transactional service enforces idempotent invoice credit, atomic serial IDs, and soft-archive', async () => {
    const { db, FieldValue } = createFakeDb({
        users: {
            'vnd-1': { uid: 'vnd-1', email: 'partner@example.com', role: 'individual', vendorStatus: 'pending', publicId: 'IND-TNB-0001' }
        },
        projects: {
            'lBpzydH2qehXGKxg8FlM': { status: 'open', workType: 'Recording', nextParticipantSeq: 0 }
        },
        invoices: {
            'inv-100': { userId: 'vnd-1', currency: 'INR', claimedAmount: 1200, status: 'pending', invoiceNumber: 'TNB-INV-100' }
        }
    });
    const claimsSet = [];
    const auth = { setCustomUserClaims: async (uid, claims) => claimsSet.push({ uid, claims }) };
    const svc = createVendorOpsService({ db, auth, FieldValue });
    const admin = { uid: 'admin-1', email: 'official@teanbrisstudio.in' };

    const decided = await svc.decideVendor(admin, 'vnd-1', 'approved', 'MSA signed');
    assert.equal(decided.publicId, 'VEN-TNB-0001');
    assert.equal(decided.role, 'vendor');
    assert.equal(claimsSet.length, 1);

    const enrolled1 = await svc.enrollViaPartnerLink(
        { uid: 'spk-1', email: 'spk1@example.com', name: 'Speaker One' },
        { vendorCode: 'VEN-TNB-0001', projectId: 'lBpzydH2qehXGKxg8FlM', locale: 'hi-IN' }
    );
    assert.equal(enrolled1.participantCode, 'PR-SP-001');
    assert.equal(enrolled1.existing, false);

    // Retry returns existing assignment without incrementing counter
    const enrolled2 = await svc.enrollViaPartnerLink(
        { uid: 'spk-1', email: 'spk1@example.com', name: 'Speaker One' },
        { vendorCode: 'VEN-TNB-0001', projectId: 'lBpzydH2qehXGKxg8FlM', locale: 'hi-IN' }
    );
    assert.equal(enrolled2.participantCode, 'PR-SP-001');
    assert.equal(enrolled2.existing, true);

    // Double settlement must credit wallet ONCE
    const s1 = await svc.settleInvoice(admin, 'inv-100', { decision: 'approved', approvedAmount: 1000 });
    const s2 = await svc.settleInvoice(admin, 'inv-100', { decision: 'paid' });
    assert.equal(s1.shouldCredit, true);
    assert.equal(s2.shouldCredit, false);

    const wallet = db._store.get('walletAccounts/vnd-1_INR');
    assert.equal(wallet.available, 1000);
    assert.equal(wallet.pending, 200);

    // Soft-archive preserves record
    const archived = await svc.archiveAssignment(admin, enrolled1.assignmentId, 'Quality re-check');
    assert.equal(archived.archived, true);
    assert.equal(db._store.get(`assignments/${enrolled1.assignmentId}`).status, 'archived');
    assert.equal(db._store.get(`assignments/${enrolled1.assignmentId}`).archiveReason, 'Quality re-check');
});

test('vendor application, withdrawal hold, payout refund, and PII-safe report filtering', () => {
    const app = validateVendorApplicationInput({
        companyName: 'Delhi Speech Partners',
        entityType: 'vendor_team',
        teamSize: 18,
        languages: 'Hindi, Bengali, Tamil',
        capabilities: 'Recording, QA',
        msaSigned: true
    });
    assert.equal(app.teamSize, 18);
    assert.deepEqual(app.languages, ['Hindi', 'Bengali', 'Tamil']);
    assert.throws(() => validateVendorApplicationInput({ companyName: 'Test Agency', msaSigned: false }), /Master Service Agreement/);

    const wd = validateWithdrawalInput({ amount: 400, currency: 'INR' }, 1000, 'INR');
    assert.equal(wd.amount, 400);
    assert.throws(() => validateWithdrawalInput({ amount: 1200, currency: 'INR' }, 1000, 'INR'), /Insufficient/);
    assert.throws(() => validateWithdrawalInput({ amount: 100, currency: 'USD' }, 1000, 'INR'), /Currency mismatch/);

    assert.equal(sanitizeQcVerdict('REWORK'), 'rework');
    assert.throws(() => sanitizeQcVerdict('delete'), /approved, rejected, or rework/);

    const rows = [
        { userId: 'u1', participantCode: 'PR-SP-001', passedUnits: 42 },
        { userId: 'u2', participantCode: 'PR-SP-002', passedUnits: 19 }
    ];
    assert.equal(filterReportRowsForCaller(rows, { uid: 'u1', participantCodes: ['PR-SP-001'] }).length, 1);
    assert.equal(filterReportRowsForCaller(rows, { uid: 'admin', isAdmin: true }).length, 2);
});
