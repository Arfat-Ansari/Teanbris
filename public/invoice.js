(function () {
    'use strict';
    const params = new URLSearchParams(location.search);
    const projectId = params.get('project') || '';
    const participationId = params.get('participation') || '';
    const el = (id) => document.getElementById(id);
    let context = null;

    function recalculate() {
        const units = Number(el('invoice-units').value || 0);
        const rate = Number(el('invoice-rate').value || 0);
        const currency = el('invoice-currency').value;
        const total = units * rate;
        let formatted = `${currency} ${total.toFixed(2)}`;
        try { formatted = new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(total); } catch (_) {}
        el('invoice-subtotal').textContent = formatted;
        el('invoice-total').textContent = formatted;
        return total;
    }

    async function init() {
        await window._firebaseReady;
        const fs = window._firestoreModule;
        const authModule = window._authModule;
        authModule.onAuthStateChanged(window._auth, async (user) => {
            if (!user) {
                location.replace('/auth?return=' + encodeURIComponent(location.pathname + location.search));
                return;
            }
            try {
                const [projectSnap, partSnap, profileSnap, invoiceSnap] = await Promise.all([
                    fs.getDoc(fs.doc(window._db, 'projects', projectId)),
                    fs.getDoc(fs.doc(window._db, 'participations', participationId)),
                    fs.getDoc(fs.doc(window._db, 'users', user.uid)),
                    fs.getDoc(fs.doc(window._db, 'invoices', participationId))
                ]);
                if (!partSnap.exists() || partSnap.data().userId !== user.uid) throw new Error('Invoice access does not match the signed-in participation.');
                const project = projectSnap.exists() ? projectSnap.data() : {};
                const part = partSnap.data();
                const profile = profileSnap.exists() ? profileSnap.data() : {};
                const eligible = Boolean(part.invoiceEligible);
                context = { fs, user, project, part, profile, eligible };

                el('invoice-project').textContent = project.name || part.projectName || 'Project';
                el('invoice-party').textContent = profile.name || user.displayName || user.email;
                el('invoice-cycle').textContent = String(part.projectEndedIteration || part.iteration || project.iteration || 1);
                el('invoice-date').value = new Date().toISOString().slice(0, 10);
                el('invoice-number').value = `TS-${new Date().getFullYear()}-${user.uid.slice(0, 6).toUpperCase()}-${participationId.slice(0, 5).toUpperCase()}`;
                el('invoice-rate').value = Number(project.rateAmount || part.rateAmount || 0) || '';
                el('invoice-address').value = profile.billingAddress || profile.address || '';
                el('invoice-tax').value = profile.gstin || profile.taxId || '';

                if (invoiceSnap.exists()) {
                    const invoice = invoiceSnap.data();
                    el('invoice-number').value = invoice.invoiceNumber || el('invoice-number').value;
                    el('invoice-date').value = invoice.invoiceDate || el('invoice-date').value;
                    el('invoice-units').value = invoice.units || '';
                    el('invoice-rate').value = invoice.rate || '';
                    el('invoice-currency').value = invoice.currency || 'INR';
                    el('invoice-tax').value = invoice.taxId || '';
                    el('invoice-address').value = invoice.billingAddress || '';
                    el('invoice-notes').value = invoice.notes || '';
                    el('invoice-record-id').textContent = `Record ${participationId} · ${invoice.status || 'submitted'}`;
                    el('invoice-status').textContent = `Invoice already recorded with status: ${invoice.status || 'submitted'}. Saving again updates the same record.`;
                }

                if (eligible) {
                    el('eligibility-message').textContent = 'This project cycle has ended. You may raise or update the invoice for this participation.';
                } else {
                    el('eligibility-message').textContent = project.status === 'ended'
                        ? 'The project is ended, but this participation is not yet marked invoice-eligible. Contact the project admin.'
                        : 'Invoice submission opens after the admin ends this project cycle.';
                    el('invoice-submit').disabled = true;
                    el('invoice-form').querySelectorAll('input,select,textarea').forEach((field) => field.disabled = true);
                }
                recalculate();
            } catch (error) {
                el('eligibility-message').textContent = error.message;
                el('invoice-submit').disabled = true;
            }
        });
    }

    ['invoice-units', 'invoice-rate', 'invoice-currency'].forEach((id) => el(id).addEventListener('input', recalculate));
    el('invoice-form').addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!context || !context.eligible) return;
        const total = recalculate();
        if (!(total > 0)) {
            el('invoice-status').textContent = 'Enter accepted units and a positive rate.';
            return;
        }
        const button = el('invoice-submit');
        button.disabled = true;
        button.textContent = 'Recording…';
        const fs = context.fs;
        const invoice = {
            userId: context.user.uid,
            userEmail: context.user.email || '',
            contributorName: context.profile.name || context.user.displayName || context.user.email,
            companyName: context.profile.company || context.profile.companyName || '',
            projectId,
            projectName: context.project.name || context.part.projectName || 'Project',
            participationId,
            projectIteration: context.part.projectEndedIteration || context.part.iteration || context.project.iteration || 1,
            invoiceNumber: el('invoice-number').value.trim(),
            invoiceDate: el('invoice-date').value,
            units: Number(el('invoice-units').value),
            rate: Number(el('invoice-rate').value),
            currency: el('invoice-currency').value,
            amount: total,
            taxId: el('invoice-tax').value.trim(),
            billingAddress: el('invoice-address').value.trim(),
            notes: el('invoice-notes').value.trim(),
            status: 'submitted',
            paymentTermsDays: '45-60',
            maximumExceptionalDays: 90,
            submittedAt: fs.serverTimestamp(),
            updatedAt: fs.serverTimestamp()
        };
        try {
            await fs.setDoc(fs.doc(window._db, 'invoices', participationId), invoice, { merge: true });
            await fs.updateDoc(fs.doc(window._db, 'participations', participationId), {
                invoiceId: participationId,
                invoiceStatus: 'submitted',
                invoiceSubmittedAt: fs.serverTimestamp(),
                step: Math.max(Number(context.part.step || 1), 5)
            });
            el('invoice-status').textContent = 'Invoice recorded. The payment target is 45–60 days after approval, with up to 90 days only for stated exceptions.';
            el('invoice-record-id').textContent = `Record ${participationId} · submitted`;
            button.textContent = 'Invoice recorded';
        } catch (error) {
            el('invoice-status').textContent = 'Could not record invoice: ' + error.message;
            button.disabled = false;
            button.textContent = 'Raise invoice';
        }
    });
    init();
})();
