(function () {
    'use strict';

    const section = document.getElementById('live-projects-sec');
    const grid = document.getElementById('homepage-projects-grid');
    if (!section || !grid) return;

    const STATUS_META = {
        live: { label: 'Live', className: 'status-live' },
        upcoming: { label: 'Upcoming', className: 'status-upcoming' },
        completed: { label: 'Completed', className: 'status-completed' }
    };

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

        grid.innerHTML = projects.map((project) => {
            const statusKey = String(project.status || 'live').toLowerCase();
            const statusMeta = STATUS_META[statusKey] || STATUS_META.live;
            const date = formatDate(project.createdAt);
            const title = escapeHtml(project.name || project.title || 'Untitled Project');
            const description = escapeHtml(createProjectSummary(project.description));
            const workType = escapeHtml(project.workType || '');

            return `
                <article class="project-card project-card--home">
                    <div class="project-card-header">
                        <h3 class="project-card-title">${title}</h3>
                        <span class="project-status-badge ${statusMeta.className}">${statusMeta.label}</span>
                    </div>
                    <p class="project-card-desc project-card-desc--clamp">${description}</p>
                    ${workType ? `<div style="margin-bottom:0.5rem;"><span class="project-meta-tag" style="background:rgba(167,139,250,0.1);color:#a78bfa;border-color:rgba(167,139,250,0.2);">${workType}</span></div>` : ''}
                    <div class="project-card-footer">
                        <span class="project-date">Posted: ${date}</span>
                        <a href="/projects" class="home-project-link">View Details</a>
                    </div>
                </article>
            `;
        }).join('');
    }

    async function loadProjects() {
        try {
            const [{ initializeApp, getApps }, { getFirestore, collection, getDocs, query, orderBy, limit }] = await Promise.all([
                import('https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js'),
                import('https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js')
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

            const projectsQuery = query(collection(db, 'projects'), orderBy('createdAt', 'desc'), limit(10));
            const snapshot = await getDocs(projectsQuery);
            const projects = snapshot.docs
                .map((doc) => ({ id: doc.id, ...doc.data() }))
                .filter((project) => project && project.visibility !== 'private')
                .slice(0, 3);

            renderProjects(projects);
        } catch (err) {
            console.warn('Homepage projects could not be loaded:', err);
            renderEmptyState('Unable to load projects at the moment. Please refresh.');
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
