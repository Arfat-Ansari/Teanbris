/*
 * Teanbris Studio — Vendor Operations Console Client
 * - Zero raw innerHTML XSS: every dynamic value is HTML-escaped.
 * - Authenticated via Firebase ID Token Bearer headers when signed in.
 * - Full interactive preview mode when signed out (no fake balances or fake projects).
 */
(function () {
    'use strict';

    const PROJECT_NAMES = {
        'lBpzydH2qehXGKxg8FlM': 'Indian Language Speaker Registration Form',
        'ljJmwNupnkkwFQw0EmAF': 'Object Image Collection Project'
    };

    const TAB_TITLES = {
        overview: 'Overview',
        apply: 'Apply & MSA',
        links: 'Partner Links',
        payout: 'Payout Profile',
        team: 'Team & Assignments',
        invoices: 'Invoices & Wallets'
    };

    const API_BASE = '/api/vendor-ops';
    let currentUser = null;
    let currentProfile = null;

    function escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function setText(id, text) {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    }

    function setStatus(id, message, type) {
        const el = document.getElementById(id);
        if (!el) return;
        el.textContent = message || '';
        el.className = 'vo-status' + (type === 'ok' ? ' vo-status--ok' : type === 'err' ? ' vo-status--err' : '');
    }

    function maskLocalAccount(acct) {
        const cleaned = String(acct || '').replace(/\s+/g, '');
        if (!cleaned) return '';
        if (cleaned.length <= 4) return '••••';
        return `${'•'.repeat(Math.min(8, cleaned.length - 4))}${cleaned.slice(-4)}`;
    }

    function formatMoney(amount, currency) {
        const num = Number(amount || 0);
        try {
            return new Intl.NumberFormat('en-IN', {
                style: 'currency',
                currency: String(currency || 'INR').toUpperCase(),
                maximumFractionDigits: 2
            }).format(num);
        } catch (_) {
            return `${String(currency || 'INR').toUpperCase()} ${num.toFixed(2)}`;
        }
    }

    function switchTab(tabName) {
        if (!TAB_TITLES[tabName]) tabName = 'overview';
        document.querySelectorAll('[data-vo-tab]').forEach((btn) => {
            const active = btn.getAttribute('data-vo-tab') === tabName;
            btn.setAttribute('aria-selected', String(active));
            btn.classList.toggle('is-active', active);
        });
        document.querySelectorAll('[data-vo-panel]').forEach((panel) => {
            panel.hidden = panel.getAttribute('data-vo-panel') !== tabName;
        });
        setText('vo-topbar-title', TAB_TITLES[tabName]);
        document.body.classList.remove('os-nav-open');
    }

    async function apiRequest(path, options = {}) {
        if (!currentUser) throw new Error('Please sign in first.');
        const token = await currentUser.getIdToken();
        const res = await fetch(`${API_BASE}${path}`, {
            method: options.method || 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                ...(options.body ? { 'Content-Type': 'application/json' } : {})
            },
            body: options.body ? JSON.stringify(options.body) : undefined
        });
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
            const err = new Error('Vendor Operations API is not connected in this local preview.');
            err.offline = true;
            throw err;
        }
        const data = await res.json();
        if (!res.ok || data.ok === false) {
            throw new Error(data.error || `Request failed (${res.status}).`);
        }
        return data;
    }

    function renderPartnerLink() {
        const projectSelect = document.getElementById('vo-project-select');
        const codeInput = document.getElementById('vo-vendor-code-display');
        const linkEl = document.getElementById('vo-generated-link');
        const copyBtn = document.getElementById('vo-copy-link-btn');
        const intakeBtn = document.getElementById('vo-open-intake-btn');
        const gateNote = document.getElementById('vo-link-gate-note');

        const projectId = projectSelect ? projectSelect.value : 'lBpzydH2qehXGKxg8FlM';
        const isApprovedVendor = Boolean(
            currentProfile &&
            currentProfile.role === 'vendor' &&
            currentProfile.vendorStatus === 'approved' &&
            currentProfile.publicId
        );

        const codeForPreview = isApprovedVendor ? currentProfile.publicId : 'VEN-TNB-XXXX';
        const previewUrl = `${window.location.origin}/partner-intake?v=${encodeURIComponent(codeForPreview)}&p=${encodeURIComponent(projectId)}`;

        if (intakeBtn) intakeBtn.href = `/partner-intake?v=${encodeURIComponent(isApprovedVendor ? currentProfile.publicId : 'VEN-TNB-0001')}&p=${encodeURIComponent(projectId)}`;

        if (!isApprovedVendor) {
            if (codeInput) codeInput.value = currentProfile?.publicId || 'Pending verification';
            if (linkEl) linkEl.textContent = previewUrl;
            if (copyBtn) copyBtn.disabled = true;
            if (gateNote) {
                gateNote.textContent = currentUser
                    ? 'Your account does not currently have approved vendor status. Partner link enrollment unlocks automatically once approved by Teanbris Studio operations.'
                    : 'Preview mode: sample link format shown below. Sign in with an approved vendor account to generate and copy your active intake URL.';
            }
            return;
        }

        if (codeInput) codeInput.value = currentProfile.publicId;
        if (linkEl) linkEl.textContent = previewUrl;
        if (copyBtn) copyBtn.disabled = false;
        if (gateNote) {
            gateNote.textContent = `Verified vendor ${currentProfile.publicId} active. Contributors opening this link enroll atomically under your vendor code.`;
        }
    }

    function renderPayoutSummary(payout) {
        if (!payout) {
            setText('vo-payout-summary', 'Not configured');
            setText('vo-payout-currency', 'Server-masked bank summary');
            setText('vo-masked-holder', 'Not set');
            setText('vo-masked-number', 'Not set');
            setText('vo-masked-code', 'Not set');
            setText('vo-masked-branch', 'Not set');
            setText('vo-masked-currency', '—');
            return;
        }
        setText('vo-payout-summary', payout.maskedAccount || 'Configured');
        setText('vo-payout-currency', `${payout.currency || 'INR'} · ${payout.ifscOrSwift || ''}`);
        setText('vo-masked-holder', payout.accountHolderName || '—');
        setText('vo-masked-number', payout.maskedAccount || '—');
        setText('vo-masked-code', payout.ifscOrSwift || '—');
        setText('vo-masked-branch', payout.branchName || '—');
        setText('vo-masked-currency', payout.currency || 'INR');
    }

    function renderWallets(wallets) {
        const tbody = document.getElementById('vo-wallets-body');
        if (!tbody) return;
        if (!wallets || !wallets.length) {
            tbody.innerHTML = `<tr><td colspan="3" class="vo-empty">${currentUser ? 'No wallet accounts initialized yet.' : 'Sign in to view live currency-separated wallet accounts.'}</td></tr>`;
            return;
        }
        tbody.innerHTML = wallets.map((w) => {
            const cur = escapeHtml(w.currency || 'INR');
            return `<tr>
                <td><strong>${cur}</strong></td>
                <td>${escapeHtml(formatMoney(w.available, w.currency))}</td>
                <td>${escapeHtml(formatMoney(w.pending, w.currency))}</td>
            </tr>`;
        }).join('');
    }

    function renderAssignments(rows) {
        const tbody = document.getElementById('vo-assignments-body');
        setText('vo-assignment-count', String(rows.length));
        if (!tbody) return;
        if (!rows.length) {
            tbody.innerHTML = `<tr><td colspan="5" class="vo-empty">${currentUser ? 'No linked assignments found yet.' : 'Sign in to inspect linked contributor assignments.'}</td></tr>`;
            return;
        }
        tbody.innerHTML = rows.map((row) => {
            const projLabel = PROJECT_NAMES[row.projectId] || row.projectCode || row.projectId || '—';
            const statusText = row.archived ? 'archived' : (row.status || 'assigned');
            const chipClass = statusText === 'archived' ? '' : ' os-chip--ok';
            return `<tr>
                <td><strong style="font-family:var(--os-mono);font-size:0.8rem;">${escapeHtml(row.participantCode || row.id || '—')}</strong></td>
                <td>${escapeHtml(projLabel)}</td>
                <td>${escapeHtml(row.locale || '—')}</td>
                <td><span class="os-chip${chipClass}">${escapeHtml(statusText)}</span></td>
                <td style="font-family:var(--os-mono);font-size:0.78rem;">${escapeHtml(row.vendorPublicId || '—')}</td>
            </tr>`;
        }).join('');
    }

    function renderInvoices(rows) {
        const tbody = document.getElementById('vo-invoices-body');
        if (!tbody) return;
        if (!rows.length) {
            tbody.innerHTML = `<tr><td colspan="6" class="vo-empty">${currentUser ? 'No invoices recorded yet.' : 'Sign in to view your invoice history.'}</td></tr>`;
            return;
        }
        tbody.innerHTML = rows.map((inv) => {
            const cur = inv.currency || 'INR';
            const ref = inv.invoiceNumber || inv.id || '—';
            const proj = PROJECT_NAMES[inv.projectId] || inv.projectId || '—';
            const status = String(inv.status || 'pending');
            const chipClass = status === 'approved' || status === 'paid' ? ' os-chip--ok' : status === 'rejected' || status === 'voided' ? '' : ' os-chip--warn';
            return `<tr>
                <td><strong style="font-family:var(--os-mono);font-size:0.8rem;">${escapeHtml(ref)}</strong></td>
                <td>${escapeHtml(proj)}</td>
                <td>${escapeHtml(formatMoney(inv.claimedAmount ?? inv.amount, cur))}</td>
                <td>${escapeHtml(inv.approvedAmount !== undefined ? formatMoney(inv.approvedAmount, cur) : '—')}</td>
                <td>${escapeHtml(cur)}</td>
                <td><span class="os-chip${chipClass}">${escapeHtml(status)}</span></td>
            </tr>`;
        }).join('');
    }

    async function loadFirestoreLists(user, profile) {
        const db = window._db;
        const fs = window._firestoreModule;
        if (!db || !fs) return;
        try {
            const ownSnap = await fs.getDocs(fs.query(fs.collection(db, 'assignments'), fs.where('userId', '==', user.uid)));
            const byId = new Map();
            ownSnap.forEach((doc) => byId.set(doc.id, { id: doc.id, ...doc.data() }));
            if (profile?.role === 'vendor' && profile?.vendorStatus === 'approved') {
                const vendorSnap = await fs.getDocs(fs.query(fs.collection(db, 'assignments'), fs.where('vendorUid', '==', user.uid)));
                vendorSnap.forEach((doc) => byId.set(doc.id, { id: doc.id, ...doc.data() }));
            }
            renderAssignments(Array.from(byId.values()));
        } catch (_) {
            renderAssignments([]);
        }
        try {
            const invSnap = await fs.getDocs(fs.query(fs.collection(db, 'invoices'), fs.where('userId', '==', user.uid)));
            renderInvoices(invSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
        } catch (_) {
            renderInvoices([]);
        }
    }

    async function hydrateAuthenticated(user) {
        currentUser = user;
        const banner = document.getElementById('vo-preview-banner');
        const signinBtn = document.getElementById('vo-sidebar-signin');
        const signoutBtn = document.getElementById('vo-signout-btn');
        if (banner) banner.hidden = true;
        if (signinBtn) signinBtn.hidden = true;
        if (signoutBtn) signoutBtn.hidden = false;

        const chip = document.getElementById('vo-session-chip');
        if (chip) {
            chip.textContent = user.email || 'Signed in';
            chip.className = 'os-chip os-chip--ok';
        }
        const initials = (user.displayName || user.email || 'TS').slice(0, 2).toUpperCase();
        setText('vo-avatar', initials);
        setText('vo-sidebar-name', user.displayName || 'Verified user');
        setText('vo-sidebar-email', user.email || 'Signed in');
        setText('vo-email', user.email || '—');
        setText('vo-name', user.displayName || '—');
        const nameInput = document.getElementById('vo-profile-name');
        if (nameInput && !nameInput.value) nameInput.value = user.displayName || '';

        let wallets = [];
        try {
            const data = await apiRequest('/me');
            currentProfile = data.profile || {};
            wallets = data.wallets || [];
            renderPayoutSummary(data.payoutProfile);
        } catch (_) {
            const db = window._db;
            const fs = window._firestoreModule;
            if (db && fs) {
                const userSnap = await fs.getDoc(fs.doc(db, 'users', user.uid)).catch(() => null);
                currentProfile = userSnap && userSnap.exists() ? userSnap.data() : { email: user.email, role: 'individual', vendorStatus: 'none' };
                const wSnap = await fs.getDocs(fs.query(fs.collection(db, 'walletAccounts'), fs.where('userId', '==', user.uid))).catch(() => null);
                if (wSnap) wallets = wSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
            } else {
                currentProfile = { email: user.email, role: 'individual', vendorStatus: 'none' };
            }
            renderPayoutSummary(null);
        }

        setText('vo-public-id', currentProfile.publicId || 'Pending');
        setText('vo-role-label', `Role: ${currentProfile.role || 'individual'}`);
        setText('vo-vendor-status', currentProfile.vendorStatus || 'none');
        if (currentProfile.name) {
            setText('vo-name', currentProfile.name);
            setText('vo-sidebar-name', currentProfile.name);
            if (nameInput) nameInput.value = currentProfile.name;
        }
        renderWallets(wallets);
        renderPartnerLink();
        await loadFirestoreLists(user, currentProfile);
    }

    function showPreviewMode() {
        currentUser = null;
        currentProfile = null;
        const banner = document.getElementById('vo-preview-banner');
        const signinBtn = document.getElementById('vo-sidebar-signin');
        const signoutBtn = document.getElementById('vo-signout-btn');
        if (banner) banner.hidden = false;
        if (signinBtn) signinBtn.hidden = false;
        if (signoutBtn) signoutBtn.hidden = true;
        const chip = document.getElementById('vo-session-chip');
        if (chip) {
            chip.textContent = 'Preview mode';
            chip.className = 'os-chip os-chip--cyan';
        }
        setText('vo-avatar', 'TS');
        setText('vo-sidebar-name', 'Preview session');
        setText('vo-sidebar-email', 'Not signed in');
        renderPartnerLink();
        renderWallets([]);
        renderAssignments([]);
        renderInvoices([]);
    }

    async function init() {
        document.querySelectorAll('[data-vo-tab]').forEach((btn) => {
            btn.addEventListener('click', () => switchTab(btn.getAttribute('data-vo-tab')));
        });
        document.querySelectorAll('[data-quick-link]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const select = document.getElementById('vo-project-select');
                if (select) select.value = btn.getAttribute('data-quick-link');
                renderPartnerLink();
                switchTab('links');
            });
        });

        document.getElementById('vo-project-select')?.addEventListener('change', renderPartnerLink);

        document.getElementById('vo-copy-link-btn')?.addEventListener('click', async () => {
            const url = document.getElementById('vo-generated-link')?.textContent || '';
            if (!url.startsWith('http')) return;
            try {
                await navigator.clipboard.writeText(url);
                setStatus('vo-link-status', 'Partner link copied to clipboard.', 'ok');
            } catch (_) {
                setStatus('vo-link-status', 'Copy manually from the box above.', 'err');
            }
        });

        document.getElementById('vo-signout-btn')?.addEventListener('click', async () => {
            if (window._auth && window._authModule) {
                await window._authModule.signOut(window._auth);
            }
        });

        document.getElementById('vo-profile-form')?.addEventListener('submit', async (event) => {
            event.preventDefault();
            if (!currentUser) {
                setStatus('vo-profile-status', 'Sign in first to save your display name to your account.', 'err');
                return;
            }
            const name = document.getElementById('vo-profile-name').value.trim();
            if (!name) return;
            setStatus('vo-profile-status', 'Saving...', '');
            try {
                await window._firestoreModule.setDoc(
                    window._firestoreModule.doc(window._db, 'users', currentUser.uid),
                    { name, updatedAt: window._firestoreModule.serverTimestamp() },
                    { merge: true }
                );
                if (currentProfile) currentProfile.name = name;
                setText('vo-name', name);
                setText('vo-sidebar-name', name);
                setStatus('vo-profile-status', 'Display name updated.', 'ok');
            } catch (err) {
                setStatus('vo-profile-status', err.message || 'Could not save display name.', 'err');
            }
        });

        document.getElementById('vo-payout-form')?.addEventListener('submit', async (event) => {
            event.preventDefault();
            const holder = document.getElementById('vo-bank-holder').value.trim();
            const acct = document.getElementById('vo-bank-account').value.replace(/\s+/g, '');
            const code = document.getElementById('vo-bank-code').value.trim().toUpperCase();
            const branch = document.getElementById('vo-bank-branch').value.trim();
            const currency = document.getElementById('vo-bank-currency').value;
            const mobile = document.getElementById('vo-bank-mobile').value.trim();

            if (holder.length < 2) return setStatus('vo-payout-status', 'Account holder name is required.', 'err');
            if (!/^[A-Za-z0-9]{6,34}$/.test(acct)) return setStatus('vo-payout-status', 'Account number / IBAN must be 6–34 alphanumeric characters.', 'err');
            if (!/^[A-Z0-9]{8,20}$/.test(code)) return setStatus('vo-payout-status', 'Valid IFSC or SWIFT/BIC code (8–20 alphanumeric) is required.', 'err');

            if (!currentUser) {
                renderPayoutSummary({
                    accountHolderName: holder,
                    maskedAccount: maskLocalAccount(acct),
                    ifscOrSwift: code,
                    branchName: branch || '—',
                    currency
                });
                document.getElementById('vo-bank-account').value = '';
                setStatus('vo-payout-status', 'Validation passed (local preview only — sign in to save securely).', 'ok');
                return;
            }

            setStatus('vo-payout-status', 'Validating and masking server-side...', '');
            try {
                const res = await apiRequest('/payout-profile', {
                    method: 'POST',
                    body: { accountHolderName: holder, accountNumber: acct, ifscOrSwift: code, branchName: branch, currency, mobileNumber: mobile }
                });
                renderPayoutSummary(res.payoutProfile);
                document.getElementById('vo-bank-account').value = '';
                setStatus('vo-payout-status', 'Payout profile saved. Account number masked.', 'ok');
            } catch (err) {
                setStatus('vo-payout-status', err.message || 'Could not save payout profile.', 'err');
            }
        });

        document.getElementById('vo-apply-form')?.addEventListener('submit', async (event) => {
            event.preventDefault();
            const companyName = document.getElementById('vo-app-company').value.trim();
            const entityType = document.getElementById('vo-app-entity').value;
            const teamSize = Number(document.getElementById('vo-app-teamsize').value || 1);
            const languages = document.getElementById('vo-app-languages').value.trim();
            const capabilities = document.getElementById('vo-app-caps').value.trim();
            const msaSigned = document.getElementById('vo-app-msa').checked;
            if (!companyName || companyName.length < 2) return setStatus('vo-apply-status', 'Organization or team name is required.', 'err');
            if (!msaSigned) return setStatus('vo-apply-status', 'Please accept the MSA checkbox to continue.', 'err');
            if (!currentUser) return setStatus('vo-apply-status', 'Validation passed (preview only — sign in to submit your live application).', 'ok');
            setStatus('vo-apply-status', 'Submitting application...', '');
            try {
                await apiRequest('/vendor/apply', {
                    method: 'POST',
                    body: { companyName, entityType, teamSize, languages, capabilities, msaSigned, msaVersion: '2026.1' }
                });
                setText('vo-vendor-status', 'pending');
                setStatus('vo-apply-status', 'Application submitted and queued for admin review.', 'ok');
            } catch (err) {
                setStatus('vo-apply-status', err.message || 'Could not submit application.', 'err');
            }
        });

        document.getElementById('vo-invoice-form')?.addEventListener('submit', async (event) => {
            event.preventDefault();
            const projectId = document.getElementById('vo-inv-project').value;
            const invoiceNumber = document.getElementById('vo-inv-number').value.trim();
            const currency = document.getElementById('vo-inv-currency').value;
            const claimedAmount = Number(document.getElementById('vo-inv-amount').value);
            const unitsCompleted = Number(document.getElementById('vo-inv-units').value || 0);
            if (!Number.isFinite(claimedAmount) || claimedAmount <= 0) return setStatus('vo-inv-status', 'Enter an amount greater than zero.', 'err');
            if (!currentUser) return setStatus('vo-inv-status', 'Validation passed (preview only — sign in to submit a live invoice).', 'ok');
            setStatus('vo-inv-status', 'Submitting invoice...', '');
            try {
                const res = await apiRequest('/invoices', { method: 'POST', body: { projectId, invoiceNumber, currency, claimedAmount, unitsCompleted } });
                setStatus('vo-inv-status', `Invoice ${res.invoiceNumber} submitted (${res.currency}).`, 'ok');
                await loadFirestoreLists(currentUser, currentProfile);
            } catch (err) {
                setStatus('vo-inv-status', err.message || 'Could not submit invoice.', 'err');
            }
        });

        document.getElementById('vo-withdraw-form')?.addEventListener('submit', async (event) => {
            event.preventDefault();
            const currency = document.getElementById('vo-wd-currency').value;
            const amount = Number(document.getElementById('vo-wd-amount').value);
            const note = document.getElementById('vo-wd-note').value.trim();
            if (!Number.isFinite(amount) || amount <= 0) return setStatus('vo-wd-status', 'Enter a withdrawal amount greater than zero.', 'err');
            if (!currentUser) return setStatus('vo-wd-status', 'Sign in to request a withdrawal from your live wallet.', 'err');
            setStatus('vo-wd-status', 'Holding balance atomically...', '');
            try {
                const res = await apiRequest('/wallet/withdraw', { method: 'POST', body: { currency, amount, note } });
                setStatus('vo-wd-status', `Withdrawal requested (${formatMoney(res.amount, res.currency)} held in pending).`, 'ok');
            } catch (err) {
                setStatus('vo-wd-status', err.message || 'Withdrawal failed.', 'err');
            }
        });

        document.getElementById('vo-load-report-btn')?.addEventListener('click', async () => {
            const projectId = document.getElementById('vo-report-project').value;
            const tbody = document.getElementById('vo-report-body');
            if (!currentUser) return setStatus('vo-report-status', 'Sign in to fetch your verified report rows.', 'err');
            setStatus('vo-report-status', 'Fetching caller-filtered report...', '');
            try {
                const res = await apiRequest(`/my-report/${encodeURIComponent(projectId)}`);
                const rows = res.rows || [];
                if (!rows.length) {
                    tbody.innerHTML = '<tr><td colspan="4" class="vo-empty">No report rows matched your participant code on this project yet.</td></tr>';
                } else {
                    tbody.innerHTML = rows.map((r) => `<tr>
                        <td style="font-family:var(--os-mono);font-size:0.8rem;">${escapeHtml(r.participantCode)}</td>
                        <td>${escapeHtml(r.passedUnits)}</td>
                        <td>${escapeHtml(r.rejectedUnits)}</td>
                        <td>${escapeHtml(r.notes || '—')}</td>
                    </tr>`).join('');
                }
                setStatus('vo-report-status', `Loaded ${rows.length} row(s) safely.`, 'ok');
            } catch (err) {
                setStatus('vo-report-status', err.message || 'Could not load report.', 'err');
            }
        });

        // Support direct hash navigation (#apply, #links, #payout, #team, #invoices)
        const initialHash = window.location.hash.replace('#', '');
        if (TAB_TITLES[initialHash]) switchTab(initialHash);

        // Start in clean preview state immediately so UI never flashes blank
        showPreviewMode();

        try {
            await window._firebaseReady;
            window._authModule.onAuthStateChanged(window._auth, (user) => {
                if (user) hydrateAuthenticated(user);
                else showPreviewMode();
            });
        } catch (_) {
            showPreviewMode();
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
