/*
 * Teanbris Studio — Unified App OS Shell Controller
 * Handles Lucide icon hydration, responsive mobile drawer, and Ctrl/Cmd+K Command Palette.
 */
(function () {
    'use strict';

    const DEFAULT_COMMANDS = [
        { label: 'Overview', group: 'Workspace', icon: 'layout-dashboard', action: () => triggerOrGo('[data-tab="overview"]', '[data-vo-tab="overview"]', '/portal') },
        { label: 'Available Projects', group: 'Workspace', icon: 'folder-open', action: () => triggerOrGo('[data-tab="projects"]', null, '/portal#projects') },
        { label: 'My Work & Pipeline', group: 'Workspace', icon: 'git-branch', action: () => triggerOrGo('[data-tab="mywork"]', null, '/portal#mywork') },
        { label: 'Submit Work Batch', group: 'Workspace', icon: 'upload-cloud', action: () => triggerOrGo('[data-tab="submit"]', null, '/portal#submit') },
        { label: 'Vendor Ops Console', group: 'Operations', icon: 'building-2', action: () => { window.location.href = '/vendor-ops'; } },
        { label: 'Apply as Partner & MSA', group: 'Operations', icon: 'file-signature', action: () => triggerOrGo('[data-vo-tab="apply"]', null, '/vendor-ops#apply') },
        { label: 'Partner Intake Links', group: 'Operations', icon: 'link-2', action: () => triggerOrGo('[data-vo-tab="links"]', null, '/vendor-ops#links') },
        { label: 'Payout Profile', group: 'Operations', icon: 'landmark', action: () => triggerOrGo('[data-vo-tab="payout"]', null, '/vendor-ops#payout') },
        { label: 'Invoices & Wallets', group: 'Operations', icon: 'wallet', action: () => triggerOrGo('[data-vo-tab="invoices"]', '[data-tab="payments"]', '/vendor-ops#invoices') },
        { label: 'Messages', group: 'Account', icon: 'message-square', action: () => triggerOrGo('[data-tab="messages"]', null, '/portal#messages') },
        { label: 'Profile & Skills', group: 'Account', icon: 'user-cog', action: () => triggerOrGo('[data-tab="profile"]', null, '/portal#profile') },
        { label: 'Public Live Projects', group: 'Site', icon: 'globe', action: () => { window.location.href = '/projects'; } },
        { label: 'Flagship Homepage', group: 'Site', icon: 'home', action: () => { window.location.href = '/'; } },
        { label: 'Support & Contact', group: 'Site', icon: 'life-buoy', action: () => { window.location.href = '/contact'; } }
    ];

    function triggerOrGo(primarySel, fallbackSel, url) {
        const el = (primarySel && document.querySelector(primarySel)) || (fallbackSel && document.querySelector(fallbackSel));
        if (el) {
            el.click();
            document.body.classList.remove('os-nav-open');
            return;
        }
        window.location.href = url;
    }

    function escapeHtml(val) {
        return String(val ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function hydrateIcons() {
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    }

    function initDrawer() {
        const toggle = document.getElementById('os-menu-btn');
        const scrim = document.getElementById('os-sidebar-scrim');
        if (toggle) {
            toggle.addEventListener('click', () => {
                document.body.classList.toggle('os-nav-open');
            });
        }
        if (scrim) {
            scrim.addEventListener('click', () => {
                document.body.classList.remove('os-nav-open');
            });
        }
    }

    function initCommandPalette() {
        const trigger = document.getElementById('os-cmd-trigger');
        const backdrop = document.createElement('div');
        backdrop.className = 'os-cmd-backdrop';
        backdrop.hidden = true;
        backdrop.innerHTML = `
            <div class="os-cmd-modal" role="dialog" aria-modal="true" aria-label="Quick command palette">
                <div class="os-cmd-input-wrap">
                    <i data-lucide="search"></i>
                    <input type="text" class="os-cmd-input" id="os-cmd-input" placeholder="Jump to view, partner links, invoices, or site..." autocomplete="off">
                    <span class="os-kbd">ESC</span>
                </div>
                <div class="os-cmd-list" id="os-cmd-list"></div>
                <div class="os-cmd-foot">
                    <span>Arrow keys to navigate · Enter to open</span>
                    <span>Teanbris OS</span>
                </div>
            </div>
        `;
        document.body.appendChild(backdrop);

        const input = backdrop.querySelector('#os-cmd-input');
        const list = backdrop.querySelector('#os-cmd-list');
        let activeIdx = 0;
        let filtered = DEFAULT_COMMANDS.slice();

        function renderList() {
            if (!filtered.length) {
                list.innerHTML = '<div style="padding:20px;text-align:center;color:#60687a;font-size:0.86rem;">No matching commands.</div>';
                return;
            }
            list.innerHTML = filtered.map((cmd, idx) => `
                <button type="button" class="os-cmd-item${idx === activeIdx ? ' is-selected' : ''}" data-cmd-idx="${idx}">
                    <span class="os-cmd-item__left"><i data-lucide="${escapeHtml(cmd.icon)}"></i><span>${escapeHtml(cmd.label)}</span></span>
                    <span class="os-cmd-item__group">${escapeHtml(cmd.group)}</span>
                </button>
            `).join('');
            hydrateIcons();
            list.querySelectorAll('[data-cmd-idx]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const item = filtered[Number(btn.getAttribute('data-cmd-idx'))];
                    close();
                    if (item) item.action();
                });
            });
        }

        function open() {
            backdrop.hidden = false;
            input.value = '';
            filtered = DEFAULT_COMMANDS.slice();
            activeIdx = 0;
            renderList();
            setTimeout(() => input.focus(), 10);
        }

        function close() {
            backdrop.hidden = true;
        }

        trigger?.addEventListener('click', open);
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) close();
        });

        input.addEventListener('input', () => {
            const q = input.value.trim().toLowerCase();
            filtered = DEFAULT_COMMANDS.filter((c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q));
            activeIdx = 0;
            renderList();
        });

        input.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                activeIdx = Math.min(filtered.length - 1, activeIdx + 1);
                renderList();
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                activeIdx = Math.max(0, activeIdx - 1);
                renderList();
            } else if (e.key === 'Enter' && filtered[activeIdx]) {
                e.preventDefault();
                const item = filtered[activeIdx];
                close();
                item.action();
            } else if (e.key === 'Escape') {
                close();
            }
        });

        document.addEventListener('keydown', (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                if (backdrop.hidden) open();
                else close();
            } else if (e.key === 'Escape' && !backdrop.hidden) {
                close();
            }
        });
    }

    function init() {
        hydrateIcons();
        initDrawer();
        initCommandPalette();
        window.teanbrisOsIcons = hydrateIcons;
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
