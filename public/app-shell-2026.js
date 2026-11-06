(function () {
    'use strict';

    if (window.__teanbrisAppShell2026) return;
    window.__teanbrisAppShell2026 = true;

    function addAdminGuidance() {
        const dashboard = document.getElementById('admin-dashboard');
        const tabs = Array.from(document.querySelectorAll('.admin-tab[data-panel]'));
        if (!dashboard || !tabs.length) return;

        const tabList = document.querySelector('.admin-tabs');
        tabList?.setAttribute('role', 'tablist');
        tabList?.setAttribute('aria-label', 'Admin workspace');
        tabs.forEach((tab) => {
            const panelName = tab.dataset.panel;
            const panel = document.getElementById(`${panelName}-panel`) || document.querySelector(`[data-admin-panel="${panelName}"]`);
            tab.setAttribute('role', 'tab');
            tab.setAttribute('aria-selected', String(tab.classList.contains('active')));
            tab.setAttribute('tabindex', tab.classList.contains('active') ? '0' : '-1');
            if (panel?.id) tab.setAttribute('aria-controls', panel.id);
            if (panel) panel.setAttribute('role', 'tabpanel');
            tab.addEventListener('click', () => {
                tabs.forEach((item) => {
                    const selected = item === tab;
                    item.setAttribute('aria-selected', String(selected));
                    item.setAttribute('tabindex', selected ? '0' : '-1');
                });
            });
        });

        tabList?.addEventListener('keydown', (event) => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const current = Math.max(0, tabs.indexOf(document.activeElement));
            let next = current;
            if (event.key === 'ArrowRight') next = (current + 1) % tabs.length;
            if (event.key === 'ArrowLeft') next = (current - 1 + tabs.length) % tabs.length;
            if (event.key === 'Home') next = 0;
            if (event.key === 'End') next = tabs.length - 1;
            tabs[next].focus();
            tabs[next].click();
        });

        const content = document.querySelector('.admin-content, .admin-container');
        if (content && !content.querySelector('.ts-admin-safety')) {
            const safety = document.createElement('aside');
            safety.className = 'ts-admin-safety';
            safety.setAttribute('aria-label', 'Live system safety note');
            safety.innerHTML = '<strong>Live operations</strong><span>Project status, audience, deadlines, approvals, and announcements affect contributor workflows. Review the target and state before publishing.</span><span>Changes are recorded by the platform</span>';
            content.prepend(safety);
        }

        const overview = document.getElementById('overview-panel') || document.querySelector('.admin-panel-section.active');
        if (overview && !overview.querySelector('.admin-flow-strip')) {
            const flow = document.createElement('ol');
            flow.className = 'admin-flow-strip';
            flow.setAttribute('aria-label', 'Admin operating flow');
            flow.innerHTML = '<li><strong>Intake</strong>Define scope and audience</li><li><strong>Assign</strong>Match projects and people</li><li><strong>Review</strong>Approve, reject, or escalate</li><li><strong>Deliver</strong>Export accepted work and records</li>';
            overview.prepend(flow);
        }

        document.querySelectorAll('.btn-delete, .action-btn.reject, [id*="delete"], [class*="delete"]').forEach((control) => {
            if (control.matches('button, a')) control.classList.add('is-destructive');
        });
    }

    function addPortalGuidance() {
        const main = document.querySelector('.vendor-container, .vendor-main, .vendor-dashboard');
        if (!main || main.querySelector('.portal-flow-strip') || document.querySelector('.vendor-login-card')) return;
        const flow = document.createElement('ol');
        flow.className = 'portal-flow-strip';
        flow.setAttribute('aria-label', 'Contributor workflow');
        flow.innerHTML = '<li><strong>Find work</strong>Review fit and requirements</li><li><strong>Join</strong>Confirm eligibility and terms</li><li><strong>Submit</strong>Upload against the brief</li><li><strong>Track</strong>See review status and messages</li>';
        const heading = main.querySelector('.vendor-welcome, .vendor-page-header, h1');
        if (heading?.parentElement === main) heading.insertAdjacentElement('afterend', flow);
        else main.prepend(flow);
    }

    function init() {
        addAdminGuidance();
        addPortalGuidance();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
})();
