(function () {
    'use strict';

    const section = document.getElementById('live-projects') || document.getElementById('live-projects-sec');
    const grid = document.getElementById('homepage-projects-grid');
    if (!section || !grid) return;

    const STATUS_META = {
        live: { label: 'Live', className: 'status-live' },
        upcoming: { label: 'Upcoming', className: 'status-upcoming' },
        completed: { label: 'Completed', className: 'status-completed' }
    };
    const VERIFIED_PROJECT_IDS = new Set([
        'lBpzydH2qehXGKxg8FlM',
        'ljJmwNupnkkwFQw0EmAF'
    ]);

    function escapeHtml(value) {
        if (!value) return '';
        const div = document.createElement('div');
        div.textContent = String(value);
        return div.innerHTML;
    }

    function formatDate(value) {
        if (!value) return 'N/A';
        try {
            const date = value.toDate ? value.toDate() : new Date(value);
            return date.toLocaleDateString(undefined, {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            });
        } catch (_) {
            return 'N/A';
        }
    }

    const PROJECT_SECTION_MARKERS = [
        'Payment Details',
        'Task Details',
        'Requirements',
        'Eligibility',
        'Project Duration',
        'Contact',
        'Note',
        'Compensation',
        'Payout',
        'Rate',
        'Rates',
        'Location',
        'Languages',
        'Work Type',
        'Deadline',
        'Deliverables',
        'How to Apply'
    ];
    const STRUCTURED_EMOJI_BREAK_PATTERN = /(?:\u{1F4CC}|\u{1F4CB}|\u{1F9FE}|\u2705|\u{1F3AF}|\u23F3|\u{1F4DE}|\u{1F4F1}|\u{1F4DD}|\u26A0\uFE0F?)/u;

    function escapeRegex(value) {
        return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function normalizeProjectDescription(text) {
        if (!text) return '';

        const markerPattern = PROJECT_SECTION_MARKERS.map(escapeRegex).join('|');

        return String(text)
            .replace(/\r\n?/g, '\n')
            .replace(/[ \t]+\n/g, '\n')
            .replace(new RegExp(`\\s+(?=${STRUCTURED_EMOJI_BREAK_PATTERN.source})`, 'gu'), '\n')
            .replace(new RegExp(`([.!?])\\s+(?=(?:${markerPattern})\\b)`, 'gi'), '$1\n')
            .replace(/\n{2,}/g, '\n')
            .trim();
    }

    function truncateText(text, maxLength) {
        if (text.length <= maxLength) return text;
        return `${text.slice(0, maxLength - 3).trimEnd()}...`;
    }

    function createProjectSummary(text) {
        const normalized = normalizeProjectDescription(text)
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean)
            .join(' ');

        if (!normalized) {
            return 'No description provided.';
        }

        return truncateText(normalized.replace(/\s{2,}/g, ' '), 170);
    }

    function renderEmptyState(message) {
        grid.innerHTML = `<div class="home-projects-empty">${escapeHtml(message)}</div>`;
    }

    function renderProjects(projects) {
        if (!projects.length) {
            renderEmptyState('No public opportunities right now. Check back soon.');
            return;
        }

        grid.innerHTML = projects.map((project, index) => {
            const statusKey = String(project.status || 'live').toLowerCase();
            const statusMeta = STATUS_META[statusKey] || STATUS_META.live;
            const date = formatDate(project.createdAt);
            const title = escapeHtml(project.name || project.title || 'Untitled Project');
            const description = escapeHtml(createProjectSummary(project.description));
            const workType = escapeHtml(project.workType || 'Multimodal Data');
            const isAudio = title.toLowerCase().includes('speech') || title.toLowerCase().includes('speaker') || title.toLowerCase().includes('voice') || workType.toLowerCase().includes('recording');

            const vectorSvg = isAudio ? `
                <div class="image-wrapper-vector project-signal project-signal--audio" role="img" aria-label="Abstract speech collection waveform">
                    <div class="project-signal__bars" aria-hidden="true">
                        <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
                    </div>
                    <span>Regional speech collection</span>
                </div>
            ` : `
                <div class="image-wrapper-vector project-signal project-signal--vision" role="img" aria-label="Abstract object image collection frame">
                    <div class="project-signal__frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
                    <span>Structured object capture</span>
                </div>
            `;

            return `
                <article class="project-card--stack" data-index="${index}">
                    <div class="card-inner">
                        <div class="card-badge-col">
                            <div class="meta-badge-group">
                                <div class="badge-tag-row">
                                    <span class="badge-tag-pill">Verified project</span>
                                    <span class="badge-status-live">${statusMeta.label}</span>
                                </div>
                                <span class="badge-worktype">${workType}</span>
                            </div>
                        </div>

                        <div class="card-image-col">
                            ${vectorSvg}
                        </div>

                        <div class="card-info-col">
                            <a href="/projects" class="project-title-link">${title}</a>
                            <p class="project-summary-text">${description}</p>
                            <span class="project-posted-date">Posted: ${date}</span>
                            <div>
                                <a href="/projects" class="view-btn" aria-label="View ${title}">
                                    <div class="btn-text-roll">
                                        <span>View</span>
                                    </div>
                                    <div class="btn-icon-circle">
                                        <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                                            <path d="M2.5 7H11.5M11.5 7L7.5 3M11.5 7L7.5 11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
                                        </svg>
                                    </div>
                                </a>
                            </div>
                        </div>
                    </div>
                </article>
            `;
        }).join('');

    }

    async function loadProjects() {
        try {
            const [{ initializeApp, getApps }, { getFirestore, collection, getDocs, query, orderBy, limit }] = await Promise.all([
                import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'),
                import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js')
            ]);

            const firebaseConfig = {
                apiKey: 'AIzaSyA2GOIRMMAl47GGax13SY-nt4s3SeqZ8Q4',
                authDomain: 'teanbris-studio.firebaseapp.com',
                projectId: 'teanbris-studio',
                storageBucket: 'teanbris-studio.firebasestorage.app',
                messagingSenderId: '767155722425',
                appId: '1:767155722425:web:30b4173fd549c3c0326368',
                measurementId: 'G-RTW93ZC0S1'
            };

            const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
            const db = getFirestore(app);

            const fallbackProjects = [
                {
                    id: "lBpzydH2qehXGKxg8FlM",
                    name: "Indian Language Speaker Registration Form",
                    workType: "Recording",
                    status: "live",
                    createdAt: new Date("2026-03-22T18:50:52.454Z"),
                    description: "Onboarding vendors and teams who can support pair-based conversational audio recordings in Indian regional languages with daily recording capacity."
                },
                {
                    id: "ljJmwNupnkkwFQw0EmAF",
                    name: "Object Image Collection Project",
                    workType: "Image Collection",
                    status: "live",
                    createdAt: new Date("2026-04-04T18:24:54.213Z"),
                    description: "Capturing high-quality images of daily-use objects using a smartphone following simple structured guidelines for computer vision datasets."
                }
            ];

            const projectsQuery = query(collection(db, 'projects'), orderBy('createdAt', 'desc'), limit(10));
            const snapshot = await getDocs(projectsQuery);
            const projects = snapshot.docs
                .map((doc) => ({ id: doc.id, ...doc.data() }))
                .filter((project) => project && VERIFIED_PROJECT_IDS.has(project.id) && project.visibility !== 'private')
                .slice(0, 2);

            renderProjects(projects.length ? projects : fallbackProjects);
        } catch (err) {
            console.warn('Homepage projects could not be loaded, using baseline:', err);
            renderProjects([
                {
                    id: "lBpzydH2qehXGKxg8FlM",
                    name: "Indian Language Speaker Registration Form",
                    workType: "Recording",
                    status: "live",
                    createdAt: new Date("2026-03-22T18:50:52.454Z"),
                    description: "Onboarding vendors and teams who can support pair-based conversational audio recordings in Indian regional languages with daily recording capacity."
                },
                {
                    id: "ljJmwNupnkkwFQw0EmAF",
                    name: "Object Image Collection Project",
                    workType: "Image Collection",
                    status: "live",
                    createdAt: new Date("2026-04-04T18:24:54.213Z"),
                    description: "Capturing high-quality images of daily-use objects using a smartphone following simple structured guidelines for computer vision datasets."
                }
            ]);
        }
    }

    let started = false;
    const start = () => {
        if (started) return;
        started = true;
        loadProjects();
    };

    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                observer.disconnect();
                start();
            });
        }, { rootMargin: '300px 0px', threshold: 0.05 });
        observer.observe(section);
    }

    const idleLoad = () => start();
    if ('requestIdleCallback' in window) {
        requestIdleCallback(idleLoad, { timeout: 3000 });
    } else {
        setTimeout(idleLoad, 3000);
    }
})();
