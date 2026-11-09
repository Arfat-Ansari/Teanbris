const http = require('http');
const fs = require('fs');
const path = require('path');

function fetch(url) {
    return new Promise((resolve, reject) => {
        http.get(url, (res) => {
            if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                const redirectUrl = new URL(res.headers.location, url).href;
                return fetch(redirectUrl).then(resolve).catch(reject);
            }
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => resolve({ status: res.statusCode, data }));
        }).on('error', reject);
    });
}

async function runTests() {
    console.log('--- STARTING COMPREHENSIVE VERIFICATION TESTS ---\n');
    let failures = 0;
    let passes = 0;

    function assert(condition, message) {
        if (condition) {
            console.log(`✅ PASS: ${message}`);
            passes++;
        } else {
            console.error(`❌ FAIL: ${message}`);
            failures++;
        }
    }

    try {
        // 1. Health check
        const health = await fetch('http://localhost:3000/api/health');
        assert(health.status === 200, 'Dev server running and healthy on port 3000');

        // 2. Index page checks
        const indexRes = await fetch('http://localhost:3000/');
        assert(indexRes.status === 200, 'index.html served with 200 OK');
        const indexHtml = indexRes.data;

        assert(indexHtml.includes('G-6FG6VE0F42'), 'index.html contains Google Tag G-6FG6VE0F42');
        assert(!indexHtml.includes('grok-video-6be8b873-d70c-4414-b491-e857a0477de9.mp4'), 'index.html has NO grok-video embed');
        assert(!indexHtml.includes('id="brand-reel"'), 'index.html has NO brand-reel section');
        assert(!indexHtml.includes('id="portfolio-section"'), 'index.html has NO commercial portfolio section');
        assert(!indexHtml.includes('id="video-lightbox"'), 'index.html has NO video lightbox modal');
        assert(!indexHtml.includes('Creative & Media Prompt.mp4'), 'index.html has NO Creative & Media Prompt video');
        assert(!indexHtml.includes('Web & Software Prompt.mp4'), 'index.html has NO Web & Software Prompt video');
        assert(indexHtml.includes('Every data') && indexHtml.includes('One owner.'), 'index.html leads with accountable end-to-end data operations');
        assert(indexHtml.includes('Creative Studio'), 'index.html surfaces Creative Studio in the hero');
        assert(indexHtml.includes('Any industry. Any data shape.'), 'index.html communicates broad industry and dataset coverage');
        assert(!indexHtml.includes('99.8% SLA'), 'index.html has NO fake 99.8% SLA badge');
        assert(!indexHtml.includes('8882396834'), 'index.html has NO phone number');

        // 3. Projects page checks
        const projectsRes = await fetch('http://localhost:3000/projects.html');
        assert(projectsRes.status === 200, 'projects.html served with 200 OK');
        const projectsHtml = projectsRes.data;

        assert(projectsHtml.includes('G-6FG6VE0F42'), 'projects.html contains Google Tag G-6FG6VE0F42');
        assert(projectsHtml.includes('Indian Language Speaker Registration Form'), 'projects.html contains real project 1');
        assert(projectsHtml.includes('Object Image Collection Project'), 'projects.html contains real project 2');
        assert(!projectsHtml.includes('curated-voice-indic-01'), 'projects.html has NO fake project curated-voice-indic-01');
        assert(!projectsHtml.includes('curated-vision-urban-02'), 'projects.html has NO fake project curated-vision-urban-02');
        assert(!projectsHtml.includes('₹2,200'), 'projects.html has NO fabricated price ₹2,200');
        assert(!projectsHtml.includes('₹3,600'), 'projects.html has NO fabricated price ₹3,600');
        assert(!projectsHtml.includes('₹4,800'), 'projects.html has NO fabricated price ₹4,800');
        assert(!projectsHtml.includes('class="project-payout-badge"'), 'projects.html has NO fabricated payout badges');

        // 4. Portfolio removal checks
        const portRes = await fetch('http://localhost:3000/portfolio.html');
        assert(portRes.status === 404, 'portfolio.html is removed');
        assert(!fs.existsSync(path.join(__dirname, '..', 'public', 'portfolio.html')), 'portfolio source file is absent');

        // 5. Services page checks
        const servRes = await fetch('http://localhost:3000/services.html');
        assert(servRes.status === 200, 'services.html served with 200 OK');
        const servHtml = servRes.data;

        assert(servHtml.includes('G-6FG6VE0F42'), 'services.html contains Google Tag G-6FG6VE0F42');
        assert(!servHtml.includes('Creative & Media Prompt.mp4'), 'services.html has NO commercial video prompt embed');
        assert(servHtml.toLowerCase().includes('human evaluation'), 'services.html features human model evaluation');

        // 6. Admin page checks
        const adminRes = await fetch('http://localhost:3000/admin.html');
        assert(adminRes.status === 200, 'admin.html served with 200 OK');
        const adminHtml = adminRes.data;
        const adminSource = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.html'), 'utf8');

        assert(!/@gmail\.com/i.test(adminHtml), 'admin.html excludes personal email addresses from ADMIN_EMAILS');
        assert(adminHtml.includes('official@teanbrisstudio.in'), 'admin.html includes official@teanbrisstudio.in in ADMIN_EMAILS');
        assert(!adminHtml.includes(`<button class="action-btn approve" onclick="updateWorkStatusFn('${'${s.id}'}', 'approved')"></button>`), 'admin.html has NO blank approval buttons for work submissions');
        assert(adminSource.includes('const project = allProjects.find'), 'admin.html safely resolves project in renderWorkTracking');
        assert(adminHtml.includes('_collection'), 'admin.html tags records with originating collections');
        assert(adminHtml.includes('updateWorkStatusFn'), 'admin.html has updateWorkStatusFn logic');
        assert(adminHtml.includes('updateParticipantStatusFn'), 'admin.html has updateParticipantStatusFn logic');
        assert(!adminHtml.includes('panel-portfolio'), 'admin.html has no portfolio panel');
        assert(adminHtml.includes('setProjectLifecycle'), 'admin.html supports reversible project lifecycle actions');

        // 7. Admin setup checks
        const setupRes = await fetch('http://localhost:3000/admin-setup.html');
        assert(setupRes.status === 200, 'admin-setup.html served with 200 OK');
        const setupHtml = setupRes.data;
        assert(!/@gmail\.com/i.test(setupHtml), 'admin-setup.html excludes personal email addresses');
        assert(!setupHtml.includes('official@teanbrisstudio.in'), 'admin-setup.html does not display the admin address');

        // 8. Verification of sync between public/ and teanbris-studio-main/public/
        const filesToCompare = [
            'index.html',
            'projects.html',
            'services.html',
            'admin.html',
            'admin-setup.html',
            'home-projects.js',
            'chatbot.js',
            'site-config.js',
            'portal.html',
            'project-agreement.html',
            'invoice.html',
            'styles.css'
        ];

        // Check phone removal across public files
        const chatbotContent = fs.readFileSync(path.join(__dirname, '..', 'public', 'chatbot.js'), 'utf8');
        assert(!chatbotContent.includes('8882396834'), 'chatbot.js has NO phone number');
        const siteConfigContent = fs.readFileSync(path.join(__dirname, '..', 'public', 'site-config.js'), 'utf8');
        assert(!siteConfigContent.includes('8882396834'), 'site-config.js has NO phone number');
        const contactContent = fs.readFileSync(path.join(__dirname, '..', 'public', 'contact.html'), 'utf8');
        assert(!contactContent.includes('8882396834'), 'contact.html has NO phone number');

        // New verification assertions
        assert(!indexHtml.includes('class="process-line"'), 'index.html has NO overlapping process-line in workflow sequence');
        assert(indexHtml.includes('Speech & audio') && indexHtml.includes('Image & video') && indexHtml.includes('Multimodal & embodied'), 'index.html contains expanded dataset coverage');
        assert(!projectsHtml.includes('#9333ea') && !projectsHtml.includes('#7e22ce'), 'projects.html has NO AI purple gradient styling');
        assert(projectsHtml.includes('id="auth-buttons"'), 'projects.html contains auth-buttons container');
        assert(adminHtml.includes('id="panel-overview"'), 'admin.html contains Overview panel');
        assert(adminHtml.includes('id="project-details-overlay"'), 'admin.html contains Project Details modal');
        assert(adminHtml.includes('id="panel-announcements"'), 'admin.html contains Announcements panel');
        assert(adminHtml.includes('id="panel-payments"'), 'admin.html contains Payments panel');
        assert(adminHtml.includes('id="panel-export-data"'), 'admin.html contains 1-click Export Data panel');

        filesToCompare.forEach(f => {
            const outerContent = fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
            const innerContent = fs.readFileSync(path.join(__dirname, '..', 'teanbris-studio-main', 'public', f), 'utf8');
            assert(outerContent === innerContent, `${f} is identical in both public directories`);
        });

    } catch (err) {
        console.error('Test execution error:', err);
        failures++;
    }

    console.log(`\n--- TEST SUMMARY: ${passes} PASSED, ${failures} FAILED ---`);
    process.exit(failures > 0 ? 1 : 0);
}

runTests();
