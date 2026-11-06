const fs = require('fs');
const path = require('path');

function patch(file, pairs) {
  const p = path.join('public', file);
  let t = fs.readFileSync(p, 'utf8');
  let n = 0;
  for (const [oldS, newS] of pairs) {
    if (!t.includes(oldS)) {
      console.log('MISS', file, '::', oldS.slice(0, 60).replace(/\n/g, ' '));
      continue;
    }
    t = t.split(oldS).join(newS);
    n++;
  }
  fs.writeFileSync(p, t, 'utf8');
  console.log('patched', file, n);
}

// 1) Footer grid now has 4 columns
patch('styles.css', [
  [
    `.footer-links {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: clamp(1.2rem, 2.7vw, 3rem);
}`,
    `.footer-links {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: clamp(1.2rem, 2.7vw, 3rem);
}`
  ],
  [
    `.footer-links {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 1.6rem 1.3rem;
    }`,
    `.footer-links {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 1.6rem 1.3rem;
    }

    .f-col a {
        min-height: 44px;
        display: flex;
        align-items: center;
    }`
  ]
]);

// 2) Fix privacy/terms hamburger class so script.js can toggle it
for (const f of ['privacy.html', 'terms.html']) {
  patch(f, [
    [
      `<button class="mobile-menu-btn" id="mobile-menu-btn" aria-label="Open menu">
                <span></span><span></span><span></span>
            </button>`,
      `<button class="nav-toggle" id="nav-toggle" aria-label="Toggle navigation">
                <span></span><span></span>
            </button>`
    ]
  ]);
}

// 3) Portal: add hamburger + script.js so mobile nav works
patch('portal.html', [
  [
    `            <div style="display: flex; align-items: center; gap: 1rem;">
                <span data-notif-bell-host></span>
                <span class="portal-user-name" data-user-name style="font-size: 0.88rem; color: #c084fc; font-weight: 600;"></span>
                <button class="btn btn-secondary" data-logout-btn type="button" style="padding: 0.45rem 1rem; font-size: 0.82rem;">Logout</button>
            </div>
        </div>
    </nav>`,
    `            <div class="portal-nav-actions" style="display: flex; align-items: center; gap: 1rem;">
                <span data-notif-bell-host></span>
                <span class="portal-user-name" data-user-name style="font-size: 0.88rem; color: #c084fc; font-weight: 600;"></span>
                <button class="btn btn-secondary" data-logout-btn type="button" style="padding: 0.45rem 1rem; font-size: 0.82rem;">Logout</button>
            </div>
            <button class="nav-toggle" id="nav-toggle" aria-label="Toggle navigation">
                <span></span><span></span>
            </button>
        </div>
    </nav>`
  ],
  [
    `    <script src="auth.js" defer></script>`,
    `    <script src="script.js" defer></script>
    <script src="auth.js" defer></script>`
  ]
]);

// Portal mobile: stack nav actions
patch('portal.html', [
  [
    `.skill-grid label { display: flex; align-items: center; gap: 0.45rem; font-weight: 400; font-size: 0.88rem; color: rgba(255,255,255,0.75); margin: 0; }
    </style>`,
    `.skill-grid label { display: flex; align-items: center; gap: 0.45rem; font-weight: 400; font-size: 0.88rem; color: rgba(255,255,255,0.75); margin: 0; }
        @media (max-width: 768px) {
            .portal-nav-actions { display: none !important; }
            .portal-tabs { padding-bottom: 0.75rem; }
            .portal-tab { padding: 0.55rem 0.9rem; font-size: 0.8rem; }
            .stat-value, .stat-card-val { font-size: 1.7rem; }
            .full-screen-modal-content, .portal-modal-content { max-height: 92vh; border-radius: 14px; }
            .field-grid { grid-template-columns: 1fr; }
        }
    </style>`
  ]
]);

// 4) Contact page needs Firebase for admin Contacts panel mirror
patch('contact.html', [
  [
    `    <script src="site-config.js" defer></script>
    <script src="ai-watchdog.js" defer></script>`,
    `    <script src="site-config.js" defer></script>
    <script src="ai-watchdog.js" defer></script>
    <script type="module" src="firebase-config.js"></script>`
  ]
]);

// 5) Legal pages: ensure they load script.js for nav toggle (already do)
console.log('done');
