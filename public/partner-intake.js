/*
 * Teanbris Studio — Partner Intake Client
 * Enrolls signed-in contributors strictly via /api/vendor-ops/partner-intake/enroll.
 * Never trusts client-supplied vendor status or overwrites admin accounts.
 */
(function () {
    'use strict';

    const PROJECT_NAMES = {
        'lBpzydH2qehXGKxg8FlM': 'Indian Language Speaker Registration Form',
        'ljJmwNupnkkwFQw0EmAF': 'Object Image Collection Project'
    };

    const params = new URLSearchParams(window.location.search);
    const vendorCode = String(params.get('v') || '').trim().toUpperCase();
    const projectId = String(params.get('p') || '').trim();
    let currentUser = null;

    function setText(id, text) {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    }

    function setStatus(msg, type) {
        const el = document.getElementById('pi-status');
        if (!el) return;
        el.textContent = msg || '';
        el.className = 'vo-status' + (type === 'ok' ? ' vo-status--ok' : type === 'err' ? ' vo-status--err' : '');
    }

    async function init() {
        setText('pi-vendor-code', vendorCode || 'Missing');
        setText('pi-project-name', PROJECT_NAMES[projectId] || projectId || 'Missing');

        const signinLink = document.getElementById('pi-signin-link');
        if (signinLink) {
            signinLink.href = `/auth?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
        }

        const warning = document.getElementById('pi-warning');
        if (!vendorCode || !projectId) {
            warning.hidden = false;
            warning.textContent = 'This partner link is missing a valid vendor code (?v=...) or project ID (?p=...). Request an updated link from your Teanbris Studio partner.';
            setText('pi-account-status', 'Link incomplete');
            return;
        }

        try {
            await window._firebaseReady;
            window._authModule.onAuthStateChanged(window._auth, (user) => {
                currentUser = user;
                if (!user) {
                    setText('pi-account-status', 'Not signed in');
                    document.getElementById('pi-auth-cta').hidden = false;
                    document.getElementById('pi-form').hidden = true;
                    return;
                }
                setText('pi-account-status', user.email || 'Signed in');
                document.getElementById('pi-auth-cta').hidden = true;
                document.getElementById('pi-form').hidden = false;
                const nameInput = document.getElementById('pi-name');
                if (nameInput && !nameInput.value && user.displayName) nameInput.value = user.displayName;
            });
        } catch (_) {
            setText('pi-account-status', 'Authentication unavailable');
        }

        document.getElementById('pi-form')?.addEventListener('submit', async (event) => {
            event.preventDefault();
            if (!currentUser) return;
            const btn = document.getElementById('pi-submit-btn');
            btn.disabled = true;
            setStatus('Verifying partner link and creating assignment...', '');

            try {
                const token = await currentUser.getIdToken();
                const res = await fetch('/api/vendor-ops/partner-intake/enroll', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        vendorCode,
                        projectId,
                        name: document.getElementById('pi-name').value.trim(),
                        locale: document.getElementById('pi-locale').value.trim()
                    })
                });
                const contentType = res.headers.get('content-type') || '';
                if (!contentType.includes('application/json')) {
                    throw new Error('Partner enrollment API is not connected in this local preview.');
                }
                const data = await res.json();
                if (!res.ok || !data.ok) {
                    throw new Error(data.error || 'Could not complete enrollment.');
                }
                setText('pi-participant-code', data.participantCode || 'Assigned');
                document.getElementById('pi-result').hidden = false;
                document.getElementById('pi-form').hidden = true;
                setStatus(data.existing ? 'You were already enrolled under this partner link.' : 'Enrollment confirmed.', 'ok');
            } catch (err) {
                setStatus(err.message || 'Enrollment failed.', 'err');
                btn.disabled = false;
            }
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
