/**
 * Teanbris Studio — Vendor Operations OS Backend Module
 *
 * Clean, transactional, least-privilege rebuild inspired by real-world vendor
 * workflows while eliminating every security, race-condition, currency-mixing,
 * XSS, and data-loss defect identified in the Yugmai audit.
 */

'use strict';

const ALLOWED_CURRENCIES = new Set(['INR', 'USD', 'EUR', 'GBP', 'SGD', 'AED']);
const ADMIN_ROLES = new Set(['admin', 'super_admin']);
const OFFICIAL_ADMIN_EMAILS = new Set(['official@teanbrisstudio.in']);

const DEFAULT_PROJECT_PREFIXES = {
    'Recording': 'PR-SP',
    'Image Collection': 'PR-IM',
    'Annotation': 'PR-AN',
    'Evaluation': 'PR-EV',
    'Transcription': 'PR-TR',
    'Quality Audit': 'PR-QA'
};

// ---------------------------------------------------------------------------
// Pure, testable helper functions (zero Firestore dependency)
// ---------------------------------------------------------------------------

function normalizeCurrency(input, fallback = 'INR') {
    const code = String(input || fallback).trim().toUpperCase();
    return ALLOWED_CURRENCIES.has(code) ? code : null;
}

function roundMoney(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return 0;
    return Math.round((num + Number.EPSILON) * 100) / 100;
}

function formatSerialId(prefix, seq, width = 4) {
    const safePrefix = String(prefix || 'ID').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    const n = Math.max(1, Math.floor(Number(seq) || 1));
    return `${safePrefix}-${String(n).padStart(width, '0')}`;
}

function formatUserPublicId(isVendor, seq) {
    return formatSerialId(isVendor ? 'VEN-TNB' : 'IND-TNB', seq, 4);
}

function formatParticipantCode(projectCode, seq) {
    const base = String(projectCode || 'PR-DATA').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    return formatSerialId(base, seq, 3);
}

function maskAccountNumber(accountNumber) {
    const cleaned = String(accountNumber || '').replace(/\s+/g, '');
    if (!cleaned) return '';
    if (cleaned.length <= 4) return '••••';
    return `${'•'.repeat(Math.min(8, cleaned.length - 4))}${cleaned.slice(-4)}`;
}

function isProtectedAdmin(userData = {}, email = '') {
    const role = String(userData.role || '').toLowerCase();
    const lowerEmail = String(email || userData.email || '').trim().toLowerCase();
    return ADMIN_ROLES.has(role) || OFFICIAL_ADMIN_EMAILS.has(lowerEmail);
}

/**
 * Role-safe vendor decision resolver (fixes Yugmai bug where single reject/remove
 * demoted admin/super_admin accounts down to "individual").
 */
function resolveVendorDecision(existingUser = {}, decision) {
    if (!['approved', 'rejected', 'suspended', 'removed'].includes(decision)) {
        throw new Error('Decision must be approved, rejected, suspended, or removed.');
    }
    const isAdminAccount = isProtectedAdmin(existingUser, existingUser.email);
    const isApproved = decision === 'approved';
    const nextRole = isAdminAccount
        ? (existingUser.role || 'admin')
        : isApproved
            ? 'vendor'
            : (decision === 'removed' ? 'individual' : (existingUser.role === 'vendor' ? 'vendor' : 'individual'));

    return {
        nextRole,
        nextVendorStatus: decision,
        needsVendorId: isApproved && !/^VEN-TNB-\d{4,}$/.test(String(existingUser.publicId || '')),
        needsIndividualId: !isApproved && !/^IND-TNB-\d{4,}$/.test(String(existingUser.publicId || '')) && !isAdminAccount
    };
}

/**
 * Role-safe partner-intake eligibility check (fixes Yugmai bugs where unapproved
 * vendors could enroll members and admins got overwritten to "studio_member").
 */
function validatePartnerIntake({ vendorData, projectData, callerUserData }) {
    if (!vendorData || vendorData.role !== 'vendor' || vendorData.vendorStatus !== 'approved') {
        return { ok: false, status: 403, error: 'This partner link is not active or the vendor is not verified.' };
    }
    if (!projectData || projectData.status !== 'open' && projectData.status !== 'live') {
        return { ok: false, status: 400, error: 'This project is not currently accepting new participants.' };
    }
    if (projectData.toolRequired === false) {
        return { ok: false, status: 400, error: 'This project does not use the partner intake tool.' };
    }
    const preserveRole = isProtectedAdmin(callerUserData || {}, callerUserData?.email)
        ? callerUserData.role
        : (callerUserData?.role === 'vendor' ? 'vendor' : 'contributor');

    return { ok: true, safeRole: preserveRole };
}

/**
 * Compute atomic invoice approval credit/hold split with strict currency check
 * and idempotency protection (fixes Yugmai double-credit & USD/INR mixing bugs).
 */
function computeInvoiceSettlement({ invoice, decision, approvedAmount, walletCurrency }) {
    if (!['approved', 'partial', 'paid', 'rejected', 'voided'].includes(decision)) {
        throw new Error('Invalid invoice decision.');
    }
    const invStatus = String(invoice.status || 'pending');
    if (['voided'].includes(invStatus)) {
        throw new Error('Voided invoices cannot be modified.');
    }
    if (invoice.walletCredited && (decision === 'rejected' || decision === 'voided')) {
        throw new Error('Already-credited invoices require a reversing adjustment entry instead of reject/void.');
    }

    const invCurrency = normalizeCurrency(invoice.currency, '');
    if (!invCurrency) {
        throw new Error(`Unsupported invoice currency: ${invoice.currency}`);
    }
    const targetCurrency = normalizeCurrency(walletCurrency, invCurrency);
    if (targetCurrency !== invCurrency) {
        throw new Error(`Currency mismatch: invoice is ${invCurrency}, wallet account is ${targetCurrency}.`);
    }

    const claimed = roundMoney(invoice.claimedAmount);
    const shouldCredit = ['approved', 'partial', 'paid'].includes(decision) && !invoice.walletCredited && claimed > 0;

    if (!shouldCredit) {
        return { shouldCredit: false, creditAmount: 0, pendingDelta: 0, currency: invCurrency, nextStatus: decision };
    }

    let creditAmount = claimed;
    if (approvedAmount !== undefined && approvedAmount !== null && approvedAmount !== '') {
        const parsed = roundMoney(approvedAmount);
        if (parsed < 0 || parsed > claimed) {
            throw new Error('Approved amount must be between 0 and the claimed amount.');
        }
        creditAmount = parsed;
    }

    const pendingDelta = roundMoney(Math.max(0, claimed - creditAmount));
    const nextStatus = decision === 'paid'
        ? 'paid'
        : pendingDelta > 0
            ? 'partial'
            : 'approved';

    return {
        shouldCredit: true,
        creditAmount,
        pendingDelta,
        currency: invCurrency,
        nextStatus
    };
}

function validateBankDetailsInput(raw = {}) {
    const accountHolderName = String(raw.accountHolderName || '').trim().slice(0, 120);
    const accountNumber = String(raw.accountNumber || '').replace(/\s+/g, '').slice(0, 34);
    const ifscOrSwift = String(raw.ifscOrSwift || raw.ifscCode || '').trim().toUpperCase().slice(0, 20);
    const branchName = String(raw.branchName || '').trim().slice(0, 120);
    const mobileNumber = String(raw.mobileNumber || '').trim().slice(0, 24);
    const currency = normalizeCurrency(raw.currency || 'INR', 'INR');

    if (!accountHolderName || accountHolderName.length < 2) {
        throw new Error('Account holder name is required.');
    }
    if (!/^[A-Za-z0-9]{6,34}$/.test(accountNumber)) {
        throw new Error('Account number / IBAN must be 6–34 alphanumeric characters.');
    }
    if (!/^[A-Z0-9]{8,20}$/.test(ifscOrSwift)) {
        throw new Error('Valid IFSC or SWIFT/BIC code is required.');
    }
    if (!currency) {
        throw new Error('Unsupported payout currency.');
    }

    return {
        accountHolderName,
        accountNumber,
        accountLast4: accountNumber.slice(-4),
        maskedAccount: maskAccountNumber(accountNumber),
        ifscOrSwift,
        branchName,
        mobileNumber,
        currency,
        payoutMethod: 'Bank Transfer'
    };
}

function validateVendorApplicationInput(raw = {}) {
    const companyName = String(raw.companyName || '').trim().slice(0, 140);
    const entityType = ['individual', 'vendor_team', 'company'].includes(raw.entityType) ? raw.entityType : 'vendor_team';
    const teamSize = Math.max(1, Math.min(10000, Math.floor(Number(raw.teamSize) || 1)));
    const languages = Array.isArray(raw.languages)
        ? raw.languages.map((v) => String(v || '').trim().slice(0, 40)).filter(Boolean).slice(0, 30)
        : String(raw.languages || '').split(',').map((v) => v.trim().slice(0, 40)).filter(Boolean).slice(0, 30);
    const capabilities = Array.isArray(raw.capabilities)
        ? raw.capabilities.map((v) => String(v || '').trim().slice(0, 50)).filter(Boolean).slice(0, 20)
        : String(raw.capabilities || '').split(',').map((v) => v.trim().slice(0, 50)).filter(Boolean).slice(0, 20);
    const proofPath = String(raw.proofPath || '').trim().slice(0, 300);
    const msaSigned = Boolean(raw.msaSigned);
    const msaVersion = String(raw.msaVersion || '2026.1').trim().slice(0, 24);
    if (!companyName || companyName.length < 2) throw new Error('Organization or team name is required.');
    if (!msaSigned) throw new Error('Master Service Agreement acknowledgement is required.');
    return { companyName, entityType, teamSize, languages, capabilities, proofPath, msaSigned, msaVersion };
}

function validateWithdrawalInput(raw = {}, walletAvailable = 0, walletCurrency = 'INR') {
    const amount = roundMoney(raw.amount);
    const currency = normalizeCurrency(raw.currency || walletCurrency, '');
    if (!currency) throw new Error(`Unsupported withdrawal currency: ${raw.currency}`);
    if (currency !== normalizeCurrency(walletCurrency, '')) {
        throw new Error(`Currency mismatch: requested ${currency}, wallet is ${walletCurrency}.`);
    }
    if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('Withdrawal amount must be greater than zero.');
    }
    if (amount > roundMoney(walletAvailable)) {
        throw new Error('Insufficient available balance in this currency wallet.');
    }
    return { amount, currency };
}

function sanitizeQcVerdict(verdict) {
    const v = String(verdict || '').trim().toLowerCase();
    if (!['approved', 'rejected', 'rework'].includes(v)) {
        throw new Error('QC verdict must be approved, rejected, or rework.');
    }
    return v;
}

function filterReportRowsForCaller(rows = [], { uid, participantCodes = [], isAdmin = false }) {
    if (isAdmin) return rows;
    const codeSet = new Set(participantCodes.map((c) => String(c || '').trim().toUpperCase()).filter(Boolean));
    return rows.filter((row) => {
        if (row.userId && row.userId === uid) return true;
        const rowCode = String(row.participantCode || row.speakerId || '').trim().toUpperCase();
        return Boolean(rowCode && codeSet.has(rowCode));
    });
}

function normalizeReportRow(raw = {}) {
    const participantCode = String(raw.participantCode || raw.speakerId || '').trim().toUpperCase().slice(0, 40);
    if (!participantCode) return null;
    return {
        participantCode,
        userId: String(raw.userId || '').trim().slice(0, 128),
        passedUnits: Math.max(0, roundMoney(raw.passedUnits ?? raw.passed ?? 0)),
        rejectedUnits: Math.max(0, roundMoney(raw.rejectedUnits ?? raw.rejected ?? 0)),
        notes: String(raw.notes || '').trim().slice(0, 300)
    };
}

// ---------------------------------------------------------------------------
// Firestore Transactional Service Layer
// ---------------------------------------------------------------------------

function createVendorOpsService({ db, auth, FieldValue }) {
    const walletAccountId = (uid, currency) => `${uid}_${String(currency).toUpperCase()}`;

    async function writeAudit(actor, action, entityType, entityId, details = {}) {
        const clean = JSON.parse(JSON.stringify(details || {}));
        await db.collection('auditLogs').add({
            actorUid: actor?.uid || 'system',
            actorEmail: actor?.email || '',
            action,
            entityType,
            entityId: String(entityId || ''),
            details: clean,
            createdAt: FieldValue.serverTimestamp()
        });
    }

    async function nextSerialId(tx, isVendor) {
        const counterRef = db.collection('system').doc('counters');
        const snap = await tx.get(counterRef);
        const data = snap.exists ? snap.data() : {};
        const field = isVendor ? 'lastVenSeq' : 'lastIndSeq';
        const nextNum = Number(data[field] || 0) + 1;
        tx.set(counterRef, { [field]: nextNum, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
        return formatUserPublicId(isVendor, nextNum);
    }

    async function ensureUserProfile(caller, body = {}) {
        const uid = caller.uid;
        const email = String(caller.email || '').trim().toLowerCase();
        const userRef = db.collection('users').doc(uid);

        return db.runTransaction(async (tx) => {
            const snap = await tx.get(userRef);
            if (snap.exists && snap.data().publicId) {
                return { uid, profile: snap.data(), created: false };
            }
            const existing = snap.exists ? snap.data() : {};
            const isAdmin = isProtectedAdmin(existing, email);
            const publicId = await nextSerialId(tx, false);
            const role = isAdmin ? (existing.role || 'super_admin') : (existing.role || 'individual');
            const profile = {
                uid,
                email,
                name: String(body.name || existing.name || caller.name || email.split('@')[0] || '').trim().slice(0, 120),
                role,
                vendorStatus: existing.vendorStatus || 'none',
                vendorTier: existing.vendorTier || 'standard',
                publicId,
                suspended: Boolean(existing.suspended),
                createdAt: existing.createdAt || FieldValue.serverTimestamp(),
                updatedAt: FieldValue.serverTimestamp()
            };
            tx.set(userRef, profile, { merge: true });
            return { uid, profile, created: !snap.exists };
        });
    }

    async function decideVendor(actor, targetUid, decision, reason = '') {
        const userRef = db.collection('users').doc(targetUid);
        const outcome = await db.runTransaction(async (tx) => {
            const snap = await tx.get(userRef);
            if (!snap.exists) throw new Error('User not found.');
            const existing = snap.data();
            const resolved = resolveVendorDecision(existing, decision);
            let publicId = existing.publicId || '';
            if (resolved.needsVendorId) publicId = await nextSerialId(tx, true);
            else if (resolved.needsIndividualId) publicId = await nextSerialId(tx, false);

            tx.set(userRef, {
                role: resolved.nextRole,
                vendorStatus: resolved.nextVendorStatus,
                publicId,
                vendorDecisionReason: String(reason || '').trim().slice(0, 500),
                vendorApprovedAt: decision === 'approved' ? FieldValue.serverTimestamp() : (existing.vendorApprovedAt || null),
                updatedAt: FieldValue.serverTimestamp()
            }, { merge: true });

            tx.set(db.collection('vendorApplications').doc(targetUid), {
                status: resolved.nextVendorStatus,
                decisionReason: String(reason || '').trim().slice(0, 500),
                reviewedBy: actor.uid,
                reviewedAt: FieldValue.serverTimestamp()
            }, { merge: true });

            return { uid: targetUid, role: resolved.nextRole, vendorStatus: resolved.nextVendorStatus, publicId };
        });

        if (auth && typeof auth.setCustomUserClaims === 'function') {
            await auth.setCustomUserClaims(targetUid, {
                role: outcome.role,
                vendorStatus: outcome.vendorStatus
            }).catch(() => {});
        }
        await writeAudit(actor, 'VENDOR_DECISION', 'user', targetUid, outcome);
        return outcome;
    }

    async function enrollViaPartnerLink(caller, { vendorCode, projectId, name, locale }) {
        const cleanVendorCode = String(vendorCode || '').trim().toUpperCase();
        const cleanProjectId = String(projectId || '').trim();
        if (!cleanVendorCode || !cleanProjectId) {
            const err = new Error('vendorCode and projectId are required.');
            err.status = 400;
            throw err;
        }

        const vndSnap = await db.collection('users').where('publicId', '==', cleanVendorCode).limit(1).get();
        if (vndSnap.empty) {
            const err = new Error('Invalid partner link.');
            err.status = 404;
            throw err;
        }
        const vendorDoc = vndSnap.docs[0];
        const vendorData = vendorDoc.data();

        const prjRef = db.collection('projects').doc(cleanProjectId);
        const userRef = db.collection('users').doc(caller.uid);
        const assignId = `${cleanProjectId}_${caller.uid}`;
        const assignRef = db.collection('assignments').doc(assignId);

        const result = await db.runTransaction(async (tx) => {
            const [prjSnap, userSnap, assignSnap] = await Promise.all([
                tx.get(prjRef),
                tx.get(userRef),
                tx.get(assignRef)
            ]);
            if (!prjSnap.exists) {
                const err = new Error('Project not found.');
                err.status = 404;
                throw err;
            }
            const prjData = prjSnap.data();
            const callerData = userSnap.exists ? userSnap.data() : { email: caller.email };
            const check = validatePartnerIntake({ vendorData, projectData: prjData, callerUserData: callerData });
            if (!check.ok) {
                const err = new Error(check.error);
                err.status = check.status;
                throw err;
            }

            if (assignSnap.exists) {
                return { assignmentId: assignId, participantCode: assignSnap.data().participantCode, existing: true };
            }

            const projectCode = prjData.code || DEFAULT_PROJECT_PREFIXES[prjData.workType] || 'PR-DATA';
            const nextSeq = Number(prjData.nextParticipantSeq || 0) + 1;
            const participantCode = formatParticipantCode(projectCode, nextSeq);

            tx.set(prjRef, { nextParticipantSeq: nextSeq, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
            tx.set(userRef, {
                uid: caller.uid,
                email: caller.email || callerData.email || '',
                name: String(name || callerData.name || caller.name || '').trim().slice(0, 120),
                role: check.safeRole,
                isVendorMember: !isProtectedAdmin(callerData, caller.email),
                vendorUid: vendorDoc.id,
                vendorPublicId: cleanVendorCode,
                updatedAt: FieldValue.serverTimestamp()
            }, { merge: true });
            tx.set(assignRef, {
                id: assignId,
                userId: caller.uid,
                projectId: cleanProjectId,
                projectCode,
                participantCode,
                vendorUid: vendorDoc.id,
                vendorPublicId: cleanVendorCode,
                locale: String(locale || '').trim().slice(0, 30),
                status: 'assigned',
                archived: false,
                completedCount: 0,
                createdAt: FieldValue.serverTimestamp(),
                updatedAt: FieldValue.serverTimestamp()
            });

            return { assignmentId: assignId, participantCode, existing: false };
        });

        if (!result.existing) {
            await writeAudit(caller, 'PARTNER_INTAKE_ENROLLED', 'assignment', result.assignmentId, {
                vendorCode: cleanVendorCode,
                projectId: cleanProjectId,
                participantCode: result.participantCode
            });
        }
        return result;
    }

    /**
     * Atomic invoice settlement: runs inside ONE Firestore transaction with
     * idempotency key `inv_${invoiceId}` so retries/double-clicks NEVER double-credit.
     */
    async function settleInvoice(actor, invoiceId, { decision, approvedAmount, adminNote = '' }) {
        const invRef = db.collection('invoices').doc(invoiceId);
        const result = await db.runTransaction(async (tx) => {
            const invSnap = await tx.get(invRef);
            if (!invSnap.exists) {
                const err = new Error('Invoice not found.');
                err.status = 404;
                throw err;
            }
            const invoice = invSnap.data();
            const currency = normalizeCurrency(invoice.currency, 'INR');
            if (!currency) throw new Error(`Unsupported currency: ${invoice.currency}`);

            const wRef = db.collection('walletAccounts').doc(walletAccountId(invoice.userId, currency));
            const ledgerRef = db.collection('walletLedger').doc(`inv_${invoiceId}`);
            const [wSnap, ledgerSnap] = await Promise.all([tx.get(wRef), tx.get(ledgerRef)]);

            const walletData = wSnap.exists ? wSnap.data() : { userId: invoice.userId, currency, available: 0, pending: 0 };
            const settlement = computeInvoiceSettlement({
                invoice: { ...invoice, walletCredited: Boolean(invoice.walletCredited || ledgerSnap.exists) },
                decision,
                approvedAmount,
                walletCurrency: walletData.currency
            });

            tx.set(invRef, {
                status: settlement.nextStatus,
                adminNote: String(adminNote || '').trim().slice(0, 600),
                ...(settlement.shouldCredit ? {
                    walletCredited: true,
                    approvedAmount: settlement.creditAmount,
                    pendingAmount: settlement.pendingDelta,
                    ledgerEntryId: `inv_${invoiceId}`
                } : {}),
                reviewedBy: actor.uid,
                reviewedAt: FieldValue.serverTimestamp(),
                updatedAt: FieldValue.serverTimestamp()
            }, { merge: true });

            if (settlement.shouldCredit) {
                tx.set(wRef, {
                    userId: invoice.userId,
                    currency: settlement.currency,
                    available: roundMoney(Number(walletData.available || 0) + settlement.creditAmount),
                    pending: roundMoney(Number(walletData.pending || 0) + settlement.pendingDelta),
                    updatedAt: FieldValue.serverTimestamp()
                }, { merge: true });

                tx.set(ledgerRef, {
                    id: `inv_${invoiceId}`,
                    userId: invoice.userId,
                    currency: settlement.currency,
                    type: settlement.pendingDelta > 0 ? 'invoice_partial_approved' : 'invoice_approved',
                    amount: settlement.creditAmount,
                    pendingHold: settlement.pendingDelta,
                    reference: `Invoice ${invoice.invoiceNumber || invoiceId}`,
                    sourceId: invoiceId,
                    createdBy: actor.uid,
                    createdAt: FieldValue.serverTimestamp()
                });
            }

            return { invoiceId, ...settlement };
        });

        await writeAudit(actor, 'INVOICE_SETTLED', 'invoice', invoiceId, result);
        return result;
    }

    /**
     * Soft-archive assignment instead of hard-deleting Storage files/records
     * (fixes Yugmai permanent data-loss bug).
     */
    async function archiveAssignment(actor, assignId, reason) {
        const cleanReason = String(reason || '').trim().slice(0, 500);
        if (!cleanReason) throw new Error('A reason is required to archive an assignment.');
        const assignRef = db.collection('assignments').doc(assignId);
        await db.runTransaction(async (tx) => {
            const snap = await tx.get(assignRef);
            if (!snap.exists) throw new Error('Assignment not found.');
            tx.set(assignRef, {
                archived: true,
                status: 'archived',
                archiveReason: cleanReason,
                archivedBy: actor.uid,
                archivedAt: FieldValue.serverTimestamp(),
                updatedAt: FieldValue.serverTimestamp()
            }, { merge: true });
        });
        await writeAudit(actor, 'ASSIGNMENT_ARCHIVED', 'assignment', assignId, { reason: cleanReason });
        return { ok: true, assignId, archived: true };
    }

    async function savePayoutProfile(caller, rawBankDetails) {
        const details = validateBankDetailsInput(rawBankDetails);
        const ref = db.collection('payoutProfiles').doc(caller.uid);
        await ref.set({
            ...details,
            updatedAt: FieldValue.serverTimestamp()
        }, { merge: true });
        await writeAudit(caller, 'PAYOUT_PROFILE_UPDATED', 'payoutProfile', caller.uid, {
            currency: details.currency,
            accountLast4: details.accountLast4
        });
        return {
            accountHolderName: details.accountHolderName,
            maskedAccount: details.maskedAccount,
            accountLast4: details.accountLast4,
            ifscOrSwift: details.ifscOrSwift,
            branchName: details.branchName,
            currency: details.currency
        };
    }

    async function applyVendor(caller, rawInput) {
        const data = validateVendorApplicationInput(rawInput);
        const appRef = db.collection('vendorApplications').doc(caller.uid);
        const userRef = db.collection('users').doc(caller.uid);
        await db.runTransaction(async (tx) => {
            const userSnap = await tx.get(userRef);
            const existing = userSnap.exists ? userSnap.data() : {};
            const isAdmin = isProtectedAdmin(existing, caller.email);
            tx.set(appRef, {
                uid: caller.uid,
                email: String(caller.email || '').trim().toLowerCase(),
                ...data,
                status: 'pending',
                submittedAt: FieldValue.serverTimestamp(),
                updatedAt: FieldValue.serverTimestamp()
            }, { merge: true });
            if (!isAdmin) {
                tx.set(userRef, {
                    companyName: data.companyName,
                    vendorStatus: existing.vendorStatus === 'approved' ? 'approved' : 'pending',
                    msaVerified: true,
                    updatedAt: FieldValue.serverTimestamp()
                }, { merge: true });
            }
        });
        await writeAudit(caller, 'VENDOR_APPLICATION_SUBMITTED', 'vendorApplication', caller.uid, {
            companyName: data.companyName,
            entityType: data.entityType,
            teamSize: data.teamSize
        });
        return { ok: true, status: 'pending' };
    }

    async function bulkDecideVendors(actor, targetUids = [], decision, reason = '') {
        const unique = Array.from(new Set((Array.isArray(targetUids) ? targetUids : []).map((u) => String(u || '').trim()).filter(Boolean))).slice(0, 50);
        const results = [];
        for (const uid of unique) {
            try {
                results.push(await decideVendor(actor, uid, decision, reason));
            } catch (err) {
                results.push({ uid, error: err.message });
            }
        }
        return { count: results.length, results };
    }

    async function setVendorPriority(actor, targetUid, tier) {
        const cleanTier = tier === 'priority' ? 'priority' : 'standard';
        await db.collection('users').doc(targetUid).set({
            vendorTier: cleanTier,
            updatedAt: FieldValue.serverTimestamp()
        }, { merge: true });
        await writeAudit(actor, 'VENDOR_TIER_UPDATED', 'user', targetUid, { vendorTier: cleanTier });
        return { uid: targetUid, vendorTier: cleanTier };
    }

    async function recordConsent(caller, { projectId, documentType, documentVersion, acceptedName }) {
        const safeName = String(acceptedName || '').trim().slice(0, 140);
        const safeType = String(documentType || 'NDA').trim().slice(0, 40);
        const safeVer = String(documentVersion || '2026.1').trim().slice(0, 24);
        if (!safeName) throw new Error('Accepted legal name is required.');
        const ref = await db.collection('consents').add({
            userId: caller.uid,
            email: String(caller.email || '').trim().toLowerCase(),
            projectId: String(projectId || '').trim().slice(0, 80),
            documentType: safeType,
            documentVersion: safeVer,
            acceptedName: safeName,
            acceptedAt: FieldValue.serverTimestamp()
        });
        return { ok: true, consentId: ref.id };
    }

    async function submitInvoice(caller, { projectId, invoiceNumber, currency, claimedAmount, unitsCompleted = 0, note = '' }) {
        const cleanCurrency = normalizeCurrency(currency || 'INR', '');
        if (!cleanCurrency) throw new Error(`Unsupported currency: ${currency}`);
        const amount = roundMoney(claimedAmount);
        if (!Number.isFinite(amount) || amount <= 0) throw new Error('Claimed amount must be greater than zero.');
        const cleanProject = String(projectId || '').trim().slice(0, 80);
        if (!cleanProject) throw new Error('Project ID is required.');
        const invNum = String(invoiceNumber || `TNB-${Date.now()}`).trim().slice(0, 60);
        const ref = await db.collection('invoices').add({
            userId: caller.uid,
            projectId: cleanProject,
            invoiceNumber: invNum,
            currency: cleanCurrency,
            claimedAmount: amount,
            amount,
            unitsCompleted: Math.max(0, roundMoney(unitsCompleted)),
            note: String(note || '').trim().slice(0, 600),
            status: 'pending',
            walletCredited: false,
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp()
        });
        await writeAudit(caller, 'INVOICE_SUBMITTED', 'invoice', ref.id, { projectId: cleanProject, currency: cleanCurrency, claimedAmount: amount });
        return { ok: true, invoiceId: ref.id, invoiceNumber: invNum, currency: cleanCurrency, status: 'pending' };
    }

    async function requestWithdrawal(caller, { amount, currency, note = '' }) {
        const cleanCurrency = normalizeCurrency(currency || 'INR', '');
        if (!cleanCurrency) throw new Error(`Unsupported currency: ${currency}`);
        const wRef = db.collection('walletAccounts').doc(walletAccountId(caller.uid, cleanCurrency));
        const reqRef = db.collection('payoutRequests').doc();
        const ledgerRef = db.collection('walletLedger').doc(`wd_${reqRef.id}`);

        const outcome = await db.runTransaction(async (tx) => {
            const wSnap = await tx.get(wRef);
            const wallet = wSnap.exists ? wSnap.data() : { userId: caller.uid, currency: cleanCurrency, available: 0, pending: 0 };
            const valid = validateWithdrawalInput({ amount, currency: cleanCurrency }, wallet.available, wallet.currency);
            const nextAvailable = roundMoney(Number(wallet.available || 0) - valid.amount);
            const nextPending = roundMoney(Number(wallet.pending || 0) + valid.amount);

            tx.set(wRef, {
                userId: caller.uid,
                currency: valid.currency,
                available: nextAvailable,
                pending: nextPending,
                updatedAt: FieldValue.serverTimestamp()
            }, { merge: true });

            tx.set(reqRef, {
                id: reqRef.id,
                userId: caller.uid,
                amount: valid.amount,
                currency: valid.currency,
                note: String(note || '').trim().slice(0, 400),
                status: 'pending',
                refunded: false,
                createdAt: FieldValue.serverTimestamp(),
                updatedAt: FieldValue.serverTimestamp()
            });

            tx.set(ledgerRef, {
                id: `wd_${reqRef.id}`,
                userId: caller.uid,
                currency: valid.currency,
                type: 'withdrawal_hold',
                amount: -valid.amount,
                reference: `Payout Request ${reqRef.id}`,
                sourceId: reqRef.id,
                createdBy: caller.uid,
                createdAt: FieldValue.serverTimestamp()
            });

            return { requestId: reqRef.id, currency: valid.currency, amount: valid.amount, available: nextAvailable, pending: nextPending };
        });

        await writeAudit(caller, 'WITHDRAWAL_REQUESTED', 'payoutRequest', outcome.requestId, outcome);
        return outcome;
    }

    async function decidePayoutRequest(actor, requestId, decision, reference = '') {
        if (!['paid', 'rejected'].includes(decision)) throw new Error('Decision must be paid or rejected.');
        const reqRef = db.collection('payoutRequests').doc(requestId);
        const outcome = await db.runTransaction(async (tx) => {
            const snap = await tx.get(reqRef);
            if (!snap.exists) throw new Error('Payout request not found.');
            const reqData = snap.data();
            if (reqData.status !== 'pending') {
                throw new Error(`Payout request already settled as ${reqData.status}.`);
            }
            const currency = normalizeCurrency(reqData.currency, 'INR');
            const wRef = db.collection('walletAccounts').doc(walletAccountId(reqData.userId, currency));
            const wSnap = await tx.get(wRef);
            const wallet = wSnap.exists ? wSnap.data() : { userId: reqData.userId, currency, available: 0, pending: 0 };
            const amount = roundMoney(reqData.amount);
            const nextPending = roundMoney(Math.max(0, Number(wallet.pending || 0) - amount));
            const nextAvailable = decision === 'rejected'
                ? roundMoney(Number(wallet.available || 0) + amount)
                : roundMoney(Number(wallet.available || 0));

            tx.set(wRef, {
                userId: reqData.userId,
                currency,
                available: nextAvailable,
                pending: nextPending,
                updatedAt: FieldValue.serverTimestamp()
            }, { merge: true });

            tx.set(reqRef, {
                status: decision,
                refunded: decision === 'rejected',
                payoutReference: String(reference || '').trim().slice(0, 120),
                reviewedBy: actor.uid,
                reviewedAt: FieldValue.serverTimestamp(),
                updatedAt: FieldValue.serverTimestamp()
            }, { merge: true });

            const ledgerRef = db.collection('walletLedger').doc(`wd_${requestId}_${decision}`);
            tx.set(ledgerRef, {
                id: `wd_${requestId}_${decision}`,
                userId: reqData.userId,
                currency,
                type: decision === 'paid' ? 'withdrawal_paid' : 'withdrawal_refund',
                amount: decision === 'rejected' ? amount : 0,
                reference: String(reference || `Payout ${requestId}`).trim().slice(0, 120),
                sourceId: requestId,
                createdBy: actor.uid,
                createdAt: FieldValue.serverTimestamp()
            });

            return { requestId, status: decision, currency, amount, available: nextAvailable, pending: nextPending };
        });
        await writeAudit(actor, 'PAYOUT_REQUEST_DECIDED', 'payoutRequest', requestId, outcome);
        return outcome;
    }

    async function releasePendingBalance(actor, targetUid, currency, amount, note = '') {
        const cleanCurrency = normalizeCurrency(currency, '');
        if (!cleanCurrency) throw new Error(`Unsupported currency: ${currency}`);
        const releaseAmt = roundMoney(amount);
        if (!Number.isFinite(releaseAmt) || releaseAmt <= 0) throw new Error('Release amount must be greater than zero.');
        const wRef = db.collection('walletAccounts').doc(walletAccountId(targetUid, cleanCurrency));
        const outcome = await db.runTransaction(async (tx) => {
            const wSnap = await tx.get(wRef);
            if (!wSnap.exists) throw new Error('Wallet account not found.');
            const wallet = wSnap.data();
            if (releaseAmt > roundMoney(wallet.pending || 0)) {
                throw new Error('Release amount exceeds pending hold balance.');
            }
            const nextPending = roundMoney(Number(wallet.pending || 0) - releaseAmt);
            const nextAvailable = roundMoney(Number(wallet.available || 0) + releaseAmt);
            tx.set(wRef, { available: nextAvailable, pending: nextPending, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
            const ledgerRef = db.collection('walletLedger').doc();
            tx.set(ledgerRef, {
                id: ledgerRef.id,
                userId: targetUid,
                currency: cleanCurrency,
                type: 'pending_released',
                amount: releaseAmt,
                reference: String(note || 'Pending hold released').trim().slice(0, 140),
                createdBy: actor.uid,
                createdAt: FieldValue.serverTimestamp()
            });
            return { userId: targetUid, currency: cleanCurrency, released: releaseAmt, available: nextAvailable, pending: nextPending };
        });
        await writeAudit(actor, 'PENDING_RELEASED', 'walletAccount', `${targetUid}_${cleanCurrency}`, outcome);
        return outcome;
    }

    async function recordQcVerdict(actor, submissionId, { verdict, note = '' }) {
        const cleanVerdict = sanitizeQcVerdict(verdict);
        const subRef = db.collection('submissions').doc(submissionId);
        await db.runTransaction(async (tx) => {
            const snap = await tx.get(subRef);
            if (!snap.exists) throw new Error('Submission not found.');
            tx.set(subRef, {
                qcStatus: cleanVerdict,
                qcNote: String(note || '').trim().slice(0, 500),
                qcReviewedBy: actor.uid,
                qcReviewedAt: FieldValue.serverTimestamp(),
                updatedAt: FieldValue.serverTimestamp()
            }, { merge: true });
        });
        await writeAudit(actor, 'QC_VERDICT', 'submission', submissionId, { verdict: cleanVerdict });
        return { ok: true, submissionId, qcStatus: cleanVerdict };
    }

    async function setAssignmentDelivery(actor, assignId, { deliveryStatus, locale }) {
        const patch = { updatedAt: FieldValue.serverTimestamp() };
        if (deliveryStatus !== undefined) patch.deliveryStatus = String(deliveryStatus).trim().slice(0, 40);
        if (locale !== undefined) patch.locale = String(locale).trim().slice(0, 30);
        await db.collection('assignments').doc(assignId).set(patch, { merge: true });
        await writeAudit(actor, 'ASSIGNMENT_UPDATED', 'assignment', assignId, patch);
        return { ok: true, assignId, ...patch };
    }

    async function importProjectReportRows(actor, projectId, rows = []) {
        const cleanProject = String(projectId || '').trim().slice(0, 80);
        if (!cleanProject) throw new Error('Project ID is required.');
        const normalized = (Array.isArray(rows) ? rows : []).map(normalizeReportRow).filter(Boolean).slice(0, 2000);
        await db.collection('projectReports').doc(cleanProject).set({
            projectId: cleanProject,
            rows: normalized,
            rowCount: normalized.length,
            updatedBy: actor.uid,
            updatedAt: FieldValue.serverTimestamp()
        }, { merge: true });
        await writeAudit(actor, 'PROJECT_REPORT_IMPORTED', 'projectReport', cleanProject, { rowCount: normalized.length });
        return { ok: true, projectId: cleanProject, rowCount: normalized.length };
    }

    return {
        ensureUserProfile,
        decideVendor,
        bulkDecideVendors,
        setVendorPriority,
        applyVendor,
        recordConsent,
        enrollViaPartnerLink,
        submitInvoice,
        settleInvoice,
        requestWithdrawal,
        decidePayoutRequest,
        releasePendingBalance,
        recordQcVerdict,
        setAssignmentDelivery,
        importProjectReportRows,
        archiveAssignment,
        savePayoutProfile,
        writeAudit
    };
}

module.exports = {
    ALLOWED_CURRENCIES,
    DEFAULT_PROJECT_PREFIXES,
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
    normalizeReportRow,
    createVendorOpsService
};
