const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');
const exists = (relative) => fs.existsSync(path.join(root, relative));
const checks = [];

function check(name, assertion, evidence) {
  let passed = false;
  let detail = evidence || '';
  try {
    passed = Boolean(typeof assertion === 'function' ? assertion() : assertion);
  } catch (error) {
    detail = error.message;
  }
  checks.push({ name, passed, evidence: detail });
}

function hasAll(source, needles) {
  return needles.every((needle) => source.includes(needle));
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'Teanbris-Completion-Audit/1.0', 'Cache-Control': 'no-cache' }
  });
  return { response, text: await response.text() };
}

async function main() {
  const index = read('public/index.html');
  const homepageJs = read('public/homepage-2026.js');
  const homepageCss = read('public/homepage-2026.css');
  const admin = read('public/admin.html');
  const portal = read('public/portal.js');
  const portalHelpers = read('public/portal-helpers.js');
  const contact = read('public/contact-form.js');
  const agreementHtml = read('public/project-agreement.html');
  const agreementJs = read('public/project-agreement.js');
  const invoiceHtml = read('public/invoice.html');
  const invoiceJs = read('public/invoice.js');
  const rules = read('firestore.rules');
  const netlify = read('netlify.toml');
  const aiMonitor = read('netlify/functions/ai-monitor.js');
  const sitemap = read('public/sitemap.xml');
  const hasCompletedHomepage = (html) => html.includes('Every data') && html.includes('operation.') && html.includes('One owner.');

  const motionReport = JSON.parse(read('scratch/motion-quality/report.json'));
  const responsiveReport = JSON.parse(read('scratch/dashboard-responsive-qa/report.json'));

  check(
    'Stable, finite hero entrance with reduced-motion support',
    motionReport.checks && Object.values(motionReport.checks).every(Boolean)
      && !homepageJs.includes('setInterval(')
      && homepageCss.includes('prefers-reduced-motion'),
    'motion-quality/report.json: every motion check true'
  );

  check(
    'All-industry and all-dataset capability is explicit',
    hasAll(index, ['Any industry. Any data shape.', 'Industries', 'Dataset programs', 'regulated, regional, expert, or unusual dataset']),
    'Homepage coverage section'
  );

  check(
    'Admin and portal layouts have no tested overlap or page overflow',
    responsiveReport.checks >= 110 && responsiveReport.failures.length === 0,
    `${responsiveReport.checks} responsive checks, ${responsiveReport.failures.length} failures`
  );

  check(
    'Projects use reversible End/Reopen cycles and preserve records',
    hasAll(admin, ['setProjectLifecycle', "status: 'ended'", "status: 'active'", 'iteration: (project.iteration || 1) + 1', 'Previous records were preserved'])
      && !/deleteProject|Delete Project/.test(admin + read('public/vendor-portal.js')),
    'Admin lifecycle code and absence of project deletion controls'
  );

  check(
    'Contact enquiries persist and are visible in the admin queue',
    hasAll(contact, ["collection(window._db, 'contact-submissions')", 'mirrorContactToFirestore'])
      && hasAll(admin, ["fetchCollection('contact-submissions'", "doc(db, 'contact-submissions'"])
      && rules.includes('match /contact-submissions/{docId}'),
    'Contact client mirror, Firestore rule, and admin Contacts panel'
  );

  check(
    'Registration, profile, sign-in, and participation identities are reconciled',
    hasAll(admin, ['allRegistrationRecords', 'allUserProfiles', 'allProjectParticipants', 'allPortalParticipations', 'const identityMap = new Map()', 'Needs reconciliation']),
    'Admin canonical identity map'
  );

  check(
    'Announcements reach the portal bell and optional browser notifications',
    hasAll(admin, ["collection(db, 'announcements')", "collection(db, 'notifications')", "targetUserId: 'all'"])
      && hasAll(portalHelpers, ['Notification.requestPermission()', "collection('notification-reads')", 'new Notification(']),
    'Admin publish flow and portal notification bell'
  );

  check(
    'Invoices open only after the project cycle ends with 45–60/90-day terms',
    hasAll(admin, ['invoiceEligible: true', 'projectEndedIteration', '45–60 days', 'up to 90 days'])
      && hasAll(invoiceJs, ['Boolean(part.invoiceEligible)', "paymentTermsDays: '45-60'", 'maximumExceptionalDays: 90'])
      && hasAll(invoiceHtml, ['45 to 60 calendar days', '90 calendar days']),
    'Lifecycle gating, Firestore rule, invoice UI, and payment terms'
  );

  check(
    'NDA and service agreement are dynamic project documents with Studio branding',
    hasAll(agreementHtml, ['/logo-icon-transparent.png', 'Teanbris Studio, Delhi, India', 'summary-project', 'summary-party'])
      && hasAll(agreementJs, ['ndaContent(projectName)', 'serviceContent(projectName', "doc(window._db, 'participations'", 'ndaAcceptedAt']),
    'Project-linked agreement renderer and electronic acceptance'
  );

  check(
    'Portfolio is absent from public deployment and route configuration',
    !exists('public/portfolio.html')
      && !exists('teanbris-studio-main/public/portfolio.html')
      && !exists('public/PORTFOLIO SECTION.mp4')
      && !exists('teanbris-studio-main/public/PORTFOLIO SECTION.mp4')
      && !/portfolio/i.test(netlify)
      && !/portfolio/i.test(sitemap),
    'No public page, media binary, sitemap URL, or Netlify route'
  );

  check(
    'Creative Studio is visible from the hero and has a real service destination',
    hasAll(index, ['ts-studio-entry', 'Creative Studio', 'https://services.teanbrisstudio.in'])
      && hasAll(read('public/site-shell-2026.js'), ['Creative Studio', 'https://services.teanbrisstudio.in']),
    'Hero entry and external Creative Studio domain'
  );

  check(
    'Health system has endpoint, scheduled scan, persistence checks, and admin reports',
    hasAll(read('netlify/functions/health.js'), ["status: 'ok'", 'scheduledMonitor'])
      && hasAll(netlify, ['[functions."ai-scheduled-check"]', 'schedule = "@hourly"'])
      && hasAll(aiMonitor, ['SITE_PAGES', 'if (!response.ok)', 'return { report: parsed, stored }'])
      && hasAll(admin, ["fetchCollection('ai-health-reports'", 'ensureAIReportStored']),
    'Netlify health/scheduled functions and admin persistence fallback'
  );

  check(
    'Exports include every raw registration and full operational datasets',
    hasAll(admin, [
      'allRegistrationRecords.length ? allRegistrationRecords : allRegistrations',
      'projectParticipants: allProjectParticipants',
      'participations: allPortalParticipations',
      'registrationRecords: allRegistrationRecords',
      'userProfiles: allUserProfiles',
      'workSubmissions: allWorkSubmissions',
      'portalSubmissions: allPortalSubmissions',
      'notificationReads: allNotificationReads',
      'aiHealthReports: allAiHealthReports'
    ]),
    'Raw CSV sources and full JSON backup'
  );

  check(
    'Generic My Files documents are removed and replaced by project-linked documents',
    !/data-panel="files"|panel-files|My Files/.test(admin)
      && hasAll(portal, ['project-agreement?project=', "kind=nda", "kind=service", 'projectName + " — NDA"']),
    'No static file repository; documents derive from project and participation IDs'
  );

  const localHome = await fetchText('http://127.0.0.1:3000/');
  const localHealth = await fetchText('http://127.0.0.1:3000/api/health');
  check(
    'Completed build is running locally',
    localHome.response.ok && hasCompletedHomepage(localHome.text)
      && localHealth.response.ok && JSON.parse(localHealth.text).status === 'ok',
    'Local homepage and health endpoint'
  );

  const liveHome = await fetchText(`https://teanbrisstudio.in/?completion-audit=${Date.now()}`);
  const liveHealth = await fetchText(`https://teanbrisstudio.in/api/health?completion-audit=${Date.now()}`);
  let liveHealthOk = false;
  try { liveHealthOk = liveHealth.response.ok && JSON.parse(liveHealth.text).status === 'ok'; } catch (_) {}
  check(
    'Completed build is deployed to the production domain',
    liveHome.response.ok && hasCompletedHomepage(liveHome.text) && liveHealthOk,
    `homepage marker=${hasCompletedHomepage(liveHome.text)}; health=${liveHealthOk}`
  );

  const passed = checks.filter((item) => item.passed).length;
  const failed = checks.filter((item) => !item.passed);
  console.log(JSON.stringify({ generatedAt: new Date().toISOString(), passed, total: checks.length, failed, checks }, null, 2));
  if (failed.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
