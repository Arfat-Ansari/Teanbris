(function () {
    'use strict';

    const params = new URLSearchParams(location.search);
    const projectId = params.get('project') || '';
    const participationId = params.get('participation') || '';
    const kind = params.get('kind') === 'service' ? 'service' : 'nda';
    let context = null;

    const el = (id) => document.getElementById(id);
    const esc = (value) => String(value || '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

    function ndaContent(projectName) {
        return `
            <section><h2>Parties and purpose</h2><p>This Non-Disclosure and Data Handling Agreement is between Teanbris Studio (the “Studio”) and the contributor or vendor identified above (the “Receiving Party”). It applies only to <strong>${esc(projectName)}</strong> and information shared for evaluating, preparing, performing, reviewing, or paying for that project.</p></section>
            <section><h2>Confidential information</h2><p>Confidential Information includes project briefs, client or end-customer identity, datasets, prompts, recordings, images, annotations, rubrics, credentials, pricing, reviewer feedback, tooling, workflow records, and any non-public business or technical information disclosed in any form. It does not include information the Receiving Party can document was lawfully public, already known without restriction, independently developed, or lawfully received from another source.</p></section>
            <section><h2>Permitted use and access</h2><p>The Receiving Party shall use Confidential Information only for the project, disclose it only to approved personnel who need access and are bound by equivalent duties, and follow the project brief, access controls, and minimum-necessary handling instructions. Credentials and project links may not be shared or reused.</p></section>
            <section><h2>Security and incident reporting</h2><p>The Receiving Party shall use reasonable administrative, technical, and physical safeguards; prevent copying to unauthorized accounts or devices; and notify the Studio without undue delay at official@teanbrisstudio.in of any suspected loss, disclosure, compromise, or unauthorized access. The Receiving Party shall preserve relevant evidence and cooperate with containment and remediation.</p></section>
            <section><h2>Dataset and personal-data restrictions</h2><p>No unrelated personal data, credentials, copyrighted material, synthetic substitution, or data outside the approved collection instructions may be introduced. The Receiving Party shall not contact data subjects or project clients unless expressly authorized, and shall not use project data to train, evaluate, or improve any separate model or service.</p></section>
            <section><h2>Ownership and publicity</h2><p>Project inputs, deliverables, annotations, validation records, and work product created for the project are assigned to the Studio or its designated client upon payment to the extent permitted by law. Pre-existing tools remain with their original owner. The Studio name, logo, client identity, project details, and samples may not be used in a portfolio, social post, case study, or marketing material without prior written approval.</p></section>
            <section><h2>Return, deletion, and retention</h2><p>On request or when access is no longer required, the Receiving Party shall stop use and securely return or delete Confidential Information, including local copies and shared links, except for records that must be retained by law. Any permitted retained copy remains confidential and inaccessible for other purposes.</p></section>
            <section><h2>Term and survival</h2><p>This agreement begins on electronic acceptance and continues through the project and any reopened cycle. Confidentiality, security, ownership, restricted-use, and deletion obligations survive project ending or termination for five years, and for trade secrets for as long as they remain protected by applicable law.</p></section>
            <section><h2>Remedies and governing law</h2><p>Unauthorized use or disclosure may cause harm not fully compensable by money, so the Studio may seek injunctive or other lawful relief. This agreement is governed by the laws of India, with courts in Delhi having jurisdiction, subject to any mandatory law or project-specific written amendment.</p></section>
            <section><h2>Electronic records and entire agreement</h2><p>The parties consent to electronic records and acceptance. This document, the project brief, and any signed statement of work form the complete agreement for its subject. A change is effective only when recorded in writing by authorized parties. If one provision is unenforceable, the remainder continues.</p></section>`;
    }

    function serviceContent(projectName, rate) {
        return `
            <section><h2>Engagement</h2><p>Teanbris Studio engages the contributor or vendor identified above to perform the approved tasks for <strong>${esc(projectName)}</strong>. The project brief, acceptance criteria, authorized tools, rate, deadline, and written change records form the statement of work for this engagement.</p></section>
            <section><h2>Scope and instructions</h2><p>The contributor shall perform only assigned work, use genuine and authorized data, follow the latest instructions and examples, meet eligibility requirements, and escalate ambiguity rather than guess. Current commercial term: <strong>${esc(rate || 'as stated in the project brief')}</strong>.</p></section>
            <section><h2>Quality, review, and correction</h2><p>Deliverables may be checked for completeness, accuracy, duplication, authenticity, technical compliance, and adherence to the brief. The Studio may request reasonable corrections for non-conforming work. Rejected, fabricated, duplicated, unauthorized, or materially non-compliant work is not payable.</p></section>
            <section><h2>Project ending, pause, and reopening</h2><p>The Studio may pause or end a project when the required volume is reached, instructions change, a client pauses acceptance, or operational or compliance concerns arise. Ending preserves participation, submission, validation, invoice, and payment records. A later reopening creates a new work cycle unless the Studio states otherwise.</p></section>
            <section><h2>Invoices and payment period</h2><p>An invoice may be raised through the portal only after the relevant project cycle is ended and invoice eligibility is shown. Subject to correct invoice details, accepted deliverables, required compliance records, and any applicable tax documentation, payment is ordinarily targeted within <strong>45 to 60 calendar days</strong> after receipt and approval of a valid invoice.</p><p>The period may extend up to <strong>90 calendar days</strong> where client acceptance is delayed, deliverables or invoice details are disputed or require correction, compliance or fraud checks remain open, banking or regulatory processing is delayed, or an event outside reasonable control affects settlement. The portal record will show the current status; an extension does not waive payment for accepted work.</p></section>
            <section><h2>Taxes and costs</h2><p>The contributor is responsible for its own taxes, registrations, insurance, equipment, connectivity, and operating costs unless the project brief expressly states otherwise. Required withholding or statutory deductions may be applied and recorded.</p></section>
            <section><h2>Confidentiality and data handling</h2><p>The project NDA and data-handling rules are incorporated into this agreement. Project material may not be reused, disclosed, sold, published, or used to train another model or service. Suspected incidents must be reported without undue delay.</p></section>
            <section><h2>Independent contractor</h2><p>The contributor acts as an independent contractor and is not an employee, agent, partner, or representative of the Studio. The contributor may not bind the Studio or make commitments on its behalf.</p></section>
            <section><h2>Intellectual property</h2><p>Upon payment, rights in project-specific deliverables and work product are assigned to the Studio or its designated client to the extent permitted by law. Each party retains ownership of its pre-existing material. The contributor warrants that submitted work is authorized and does not knowingly infringe third-party rights.</p></section>
            <section><h2>Suspension and termination</h2><p>Either party may stop future work by written notice. The Studio may suspend access immediately for security, fraud, confidentiality, or material quality concerns. Ending the relationship does not remove confidentiality, ownership, audit, correction, invoice, or payment obligations already accrued.</p></section>
            <section><h2>Records, notices, and governing law</h2><p>Portal entries, project messages, validation records, and electronic acceptance form the operational record. Notices to the Studio may be sent to official@teanbrisstudio.in. This agreement is governed by the laws of India, with courts in Delhi having jurisdiction, subject to mandatory law and written project-specific terms.</p></section>`;
    }

    async function init() {
        await window._firebaseReady;
        const auth = window._auth;
        const authModule = window._authModule;
        const fs = window._firestoreModule;
        authModule.onAuthStateChanged(auth, async (user) => {
            if (!user) {
                location.replace('/auth?return=' + encodeURIComponent(location.pathname + location.search));
                return;
            }
            if (!projectId || !participationId) {
                el('document-title').textContent = 'Project document unavailable';
                el('agreement-content').innerHTML = '<p>Return to the portal and open this document from a project record.</p>';
                el('accept-document').disabled = true;
                return;
            }

            try {
                const [projectSnap, partSnap, profileSnap] = await Promise.all([
                    fs.getDoc(fs.doc(window._db, 'projects', projectId)),
                    fs.getDoc(fs.doc(window._db, 'participations', participationId)),
                    fs.getDoc(fs.doc(window._db, 'users', user.uid))
                ]);
                if (!partSnap.exists() || partSnap.data().userId !== user.uid) throw new Error('This participation record is not available to the signed-in account.');

                const project = projectSnap.exists() ? projectSnap.data() : {};
                const part = partSnap.data();
                const profile = profileSnap.exists() ? profileSnap.data() : {};
                const projectName = project.name || part.projectName || 'Project';
                const partyName = profile.name || user.displayName || user.email;
                const partyRole = profile.company || profile.companyName || profile.type || 'Individual contributor';
                const title = kind === 'nda' ? 'Non-Disclosure & Data Handling Agreement' : 'Contributor Service Agreement';
                const acceptedAt = kind === 'nda' ? part.ndaAcceptedAt : part.serviceAgreementAcceptedAt;

                context = { user, fs, project, part, profile, partyName, partyRole };
                document.title = `${title} · ${projectName}`;
                el('document-title').textContent = title;
                el('document-version').textContent = `Version 2026.11 · ${kind === 'nda' ? 'NDA' : 'Service'} · Project-specific`;
                el('summary-project').textContent = projectName;
                el('summary-party').textContent = `${partyName} · ${partyRole}`;
                el('summary-date').textContent = new Date().toLocaleDateString(undefined, { day: '2-digit', month: 'long', year: 'numeric' });
                el('agreement-content').innerHTML = kind === 'nda' ? ndaContent(projectName) : serviceContent(projectName, project.rate || project.payout);
                el('accept-name').value = partyName;
                el('accept-role').value = partyRole;
                el('switch-document').textContent = kind === 'nda' ? 'Open service agreement' : 'Open NDA';
                params.set('kind', kind === 'nda' ? 'service' : 'nda');
                el('switch-document').href = `${location.pathname}?${params.toString()}`;

                if (acceptedAt) {
                    el('agreement-status').textContent = `Accepted by ${kind === 'nda' ? part.ndaAcceptedName : part.serviceAgreementAcceptedName || partyName}.`;
                    el('accept-document').textContent = 'Accepted';
                }
            } catch (error) {
                el('document-title').textContent = 'Project document unavailable';
                el('agreement-content').innerHTML = `<p>${esc(error.message)}</p>`;
                el('accept-document').disabled = true;
            }
        });
    }

    el('accept-document').addEventListener('click', async () => {
        if (!context) return;
        const name = el('accept-name').value.trim();
        const role = el('accept-role').value.trim();
        if (!name || !el('accept-check').checked) {
            el('agreement-status').textContent = 'Enter your legal name and confirm acceptance.';
            return;
        }
        const button = el('accept-document');
        button.disabled = true;
        button.textContent = 'Recording…';
        const timestamp = context.fs.serverTimestamp();
        const update = kind === 'nda' ? {
            ndaAcceptedAt: timestamp,
            ndaAcceptedName: name,
            ndaAcceptedRole: role,
            ndaVersion: '2026.11',
            ndaUrl: location.href,
            ndaLink: location.href,
            step: Math.max(Number(context.part.step || 1), 3),
            status: context.part.status === 'interest' || context.part.status === 'training'
                ? 'in-progress'
                : (context.part.status || 'in-progress')
        } : {
            serviceAgreementAcceptedAt: timestamp,
            serviceAgreementAcceptedName: name,
            serviceAgreementAcceptedRole: role,
            serviceAgreementVersion: '2026.11',
            serviceAgreementUrl: location.href
        };
        try {
            await context.fs.updateDoc(context.fs.doc(window._db, 'participations', participationId), update);
            el('agreement-status').textContent = 'Acceptance recorded with your project participation.';
            button.textContent = 'Accepted';
        } catch (error) {
            el('agreement-status').textContent = 'Could not record acceptance: ' + error.message;
            button.disabled = false;
            button.textContent = 'Accept agreement';
        }
    });

    init();
})();
