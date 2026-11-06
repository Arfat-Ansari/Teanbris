const fs = require('fs');

function replaceAll(label, file, oldStr, newStr) {
  let t = fs.readFileSync(file, 'utf8');
  if (!t.includes(oldStr)) {
    console.log('NOT FOUND:', label);
    return false;
  }
  const count = t.split(oldStr).length - 1;
  t = t.split(oldStr).join(newStr);
  fs.writeFileSync(file, t, 'utf8');
  console.log('fixed:', label, '(' + count + ')');
  return true;
}

// ---------- admin.html ----------
const admin = 'public/admin.html';

// 1) Remove premature </div> that closes .admin-reg-card while form is open
// Structure should be: card > form > fields + buttons > /form > /card
replaceAll(
  'create-form nesting',
  admin,
  `                            <!-- Google Forms-style Form Builder -->
                            <div class="fb-container" id="cp-form-builder"></div>

                    </div>

                    <div style="display:flex;gap:0.5rem;margin-top:1.25rem;">
                        <button type="submit" class="create-project-btn" id="cp-submit-btn">Create
                            Project</button>
                        <button type="button" class="toggle-form-btn" id="cancel-create"
                            style="margin:0;">Cancel</button>
                    </div>
                    </form>
                </div>`,
  `                            <!-- Google Forms-style Form Builder -->
                            <div class="fb-container" id="cp-form-builder"></div>

                            <div style="display:flex;gap:0.5rem;margin-top:1.25rem;">
                                <button type="submit" class="create-project-btn" id="cp-submit-btn">Create
                                    Project</button>
                                <button type="button" class="toggle-form-btn" id="cancel-create"
                                    style="margin:0;">Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>`
);

// 2) Unify Firestore collections with portal.js (participations + submissions)
//    Keep legacy reads merged so old data still shows.
replaceAll(
  'loadAllData collections',
  admin,
  `                const [regs, users, signins, contacts, projects, participants, submissions, messages, portfolioItems, healthLogs] = await Promise.all([
                    fetchCollection('registrations', 'registeredAt'),
                    fetchCollection('users', 'createdAt'),
                    fetchCollection('signin-logs', 'timestamp'),
                    fetchCollection('contact-submissions', 'submittedAt'),
                    fetchCollection('projects', 'createdAt'),
                    fetchCollection('project-participants', 'joinedAt'),
                    fetchCollection('work-submissions', 'submittedAt'),
                    fetchCollection('messages', 'sentAt'),
                    fetchCollection('portfolio', 'createdAt'),
                    fetchCollection('system-health-logs', 'timestamp')
                ]);`,
  `                const [regs, users, signins, contacts, projects, legacyParticipants, portalParticipations, legacySubmissions, portalSubmissions, legacyMessages, portfolioItems, healthLogs] = await Promise.all([
                    fetchCollection('registrations', 'registeredAt'),
                    fetchCollection('users', 'createdAt'),
                    fetchCollection('signin-logs', 'timestamp'),
                    fetchCollection('contact-submissions', 'submittedAt'),
                    fetchCollection('projects', 'createdAt'),
                    fetchCollection('project-participants', 'joinedAt'),
                    fetchCollection('participations', 'createdAt'),
                    fetchCollection('work-submissions', 'submittedAt'),
                    fetchCollection('submissions', 'submittedAt'),
                    fetchCollection('messages', 'sentAt'),
                    fetchCollection('portfolio', 'createdAt'),
                    fetchCollection('system-health-logs', 'timestamp')
                ]);

                // Normalize portal participations into the admin participant shape
                const normalizedPortalParts = portalParticipations.map(p => ({
                    ...p,
                    joinedAt: p.createdAt || p.joinedAt,
                    name: p.userName || p.name || p.userEmail || p.userId || 'Participant',
                    email: p.userEmail || p.email || '',
                    projectId: p.projectId,
                    status: p.status || 'interest'
                }));

                const normalizedPortalSubs = portalSubmissions.map(s => ({
                    ...s,
                    userName: s.userName || s.userEmail || s.userId || 'Contributor',
                    projectName: s.projectName || s.projectId || 'Project',
                    status: s.status || 'pending-review'
                }));`
);

replaceAll(
  'assign merged arrays',
  admin,
  `                allSignins = signins;
                allContacts = contacts;
                allProjects = projects;
                allParticipants = participants;
                allSubmissions = submissions;
                allMessages = messages;`,
  `                allSignins = signins;
                allContacts = contacts;
                allProjects = projects;
                allParticipants = [...legacyParticipants, ...normalizedPortalParts];
                allSubmissions = [...legacySubmissions, ...normalizedPortalSubs];
                allMessages = legacyMessages;`
);

// 3) Save custom form fields under BOTH customFields (legacy) and formFields (portal)
replaceAll(
  'create project formFields',
  admin,
  `                    customFields: cpFormBuilder.getFields()
                };

                await addDoc(collection(db, 'projects'), {
                    ...data,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp()
                });`,
  `                    customFields: cpFormBuilder.getFields(),
                    formFields: mapBuilderFieldsForPortal(cpFormBuilder.getFields())
                };

                await addDoc(collection(db, 'projects'), {
                    ...data,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp()
                });`
);

// Edit project save also writes formFields
replaceAll(
  'edit project formFields',
  admin,
  `                    customFields: epFormBuilder.getFields()`,
  `                    customFields: epFormBuilder.getFields(),
                    formFields: mapBuilderFieldsForPortal(epFormBuilder.getFields())`
);

// 4) Add mapper helper + safer escapeHtml near other helpers
replaceAll(
  'escapeHtml helper',
  admin,
  `        function escapeHtml(txt) {`,
  `        // Translate FormBuilder types into portal.js join-form types
        function mapBuilderFieldsForPortal(fields) {
            const typeMap = {
                text: 'short-text',
                textarea: 'long-text',
                select: 'dropdown',
                multichoice: 'multiple-choice',
                file: 'file-upload',
                number: 'number',
                date: 'date',
                section: 'section',
                image: 'image',
                video: 'video',
                header: 'header'
            };
            return (fields || []).map(f => ({
                ...f,
                type: typeMap[f.type] || f.type
            }));
        }

        function escapeHtml(txt) {`
);

// 5) Harden escapeHtml for attribute contexts
replaceAll(
  'escapeHtml encode quotes',
  admin,
  `        function escapeHtml(txt) {
            if (!txt) return '';
            const div = document.createElement('div');
            div.textContent = txt;
            return div.innerHTML;
        }`,
  `        function escapeHtml(txt) {
            if (txt === null || txt === undefined) return '';
            return String(txt)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }`
);

// 6) Remove hardcoded local password bypass
replaceAll(
  'remove admin123 bypass',
  admin,
  `            
            // ── LOCAL DEV BYPASS (remove before production) ──
            const isLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);
            if (isLocal && password === "admin123") {
                loginView.style.display = "none";
                dashboard.style.display = "block";
                userEmailEl.textContent = "DEV MODE (local)";
                loadAllData();
                return;
            }`,
  `
`
);

// 7) Align create-status options with edit (add paused/ended)
replaceAll(
  'status options',
  admin,
  `                                    <select id="cp-status" required>
                                        <option value="active">Active</option>
                                        <option value="upcoming">Upcoming</option>
                                        <option value="completed">Completed</option>
                                    </select>`,
  `                                    <select id="cp-status" required>
                                        <option value="active">Active</option>
                                        <option value="upcoming">Upcoming</option>
                                        <option value="paused">Paused</option>
                                        <option value="completed">Completed</option>
                                        <option value="ended">Ended</option>
                                    </select>`
);

// 8) Participant search also matches languages/status
replaceAll(
  'participant search fields',
  admin,
  `            const searchTerm = (document.getElementById('participant-search').value || '').toLowerCase();`,
  `            const searchTerm = (document.getElementById('participant-search').value || '').toLowerCase();
            const searchBlob = (p) => [p.name, p.email, p.company, p.companyName, p.status, (p.languages || []).join(' ')]
                .filter(Boolean).join(' ').toLowerCase();`
);

// ---------- auth.js: don't grant admin on error ----------
replaceAll(
  'guardPage admin fail-closed',
  'public/auth.js',
  `    } catch (err) {
      console.error("[auth] Guard check error:", err);
      if (typeof onAllowed === "function") {
        onAllowed(user, { name: user.displayName || "User", email: user.email, role: "contributor" });
      }
    }`,
  `    } catch (err) {
      console.error("[auth] Guard check error:", err);
      // Fail closed for admin pages — never grant elevated access on error.
      if (requiredRole === "admin") {
        window.location.href = "/portal.html";
        return;
      }
      if (typeof onAllowed === "function") {
        onAllowed(user, { name: user.displayName || "User", email: user.email, role: "contributor" });
      }
    }`
);

// ---------- admin-setup.html: no password echo, getApps guard ----------
replaceAll(
  'admin-setup getApps',
  'public/admin-setup.html',
  `        import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';`,
  `        import { initializeApp, getApps } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';`
);

replaceAll(
  'admin-setup init guard',
  'public/admin-setup.html',
  `        const app = initializeApp({`,
  `        const existing = getApps();
        const app = existing[0] || initializeApp({`
);

replaceAll(
  'admin-setup no password echo 1',
  'public/admin-setup.html',
  `                credsEl.innerHTML = '<strong>Your Login Credentials:</strong><br>Email: <strong>official@teanbrisstudio.in</strong><br>Password: <strong>' + password + '</strong><br><br>Go to <a href="admin.html" style="color:#60a5fa;">admin.html</a> and sign in with these credentials.';`,
  `                credsEl.textContent = 'Account created. Sign in at admin.html with the email and password you just set. Do not share these credentials.';`
);

replaceAll(
  'admin-setup no password echo 2',
  'public/admin-setup.html',
  `                        credsEl.innerHTML = '<strong>Your Login Credentials:</strong><br>Email: <strong>official@teanbrisstudio.in</strong><br>Password: <strong>' + password + '</strong><br><br>Go to <a href="admin.html" style="color:#60a5fa;">admin.html</a> and sign in.';`,
  `                        credsEl.textContent = 'Account exists and this password works. Sign in at admin.html.';`
);

console.log('done');
