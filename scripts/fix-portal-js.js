const fs = require('fs');
const p = 'public/portal.js';
let t = fs.readFileSync(p, 'utf8');
const before = t;

function tryReplace(label, oldStr, newStr) {
  if (t.includes(oldStr)) {
    t = t.split(oldStr).join(newStr);
    console.log('fixed:', label);
    return true;
  }
  console.log('NOT found:', label);
  return false;
}

// Normalize nothing; handle both CRLF and LF by testing both.
const variants = (s) => [s, s.replace(/\n/g, '\r\n')];

// 1) double-init guard
const oldInitLF = [
  '  // Now init the page',
  '  document.addEventListener("DOMContentLoaded", function () {',
  '    guardPage("any", function (user, profile) {',
  '      initPortal(user, profile);',
  '    });',
  '  });',
  '',
  '  // If DOMContentLoaded already fired',
  '  if (document.readyState !== "loading") {',
  '    guardPage("any", function (user, profile) {',
  '      initPortal(user, profile);',
  '    });',
  '  }',
  '})();'
].join('\n');
const newInitLF = [
  '  // Init once — deferred scripts can see readyState "interactive" AND still',
  '  // receive DOMContentLoaded, so only one path may call guardPage.',
  '  var _portalStarted = false;',
  '  function startPortalOnce() {',
  '    if (_portalStarted) return;',
  '    _portalStarted = true;',
  '    guardPage("any", function (user, profile) {',
  '      initPortal(user, profile);',
  '    });',
  '  }',
  '',
  '  if (document.readyState === "loading") {',
  '    document.addEventListener("DOMContentLoaded", startPortalOnce);',
  '  } else {',
  '    startPortalOnce();',
  '  }',
  '})();'
].join('\n');
if (!tryReplace('double-init', oldInitLF, newInitLF)) {
  tryReplace('double-init-crlf', oldInitLF.replace(/\n/g, '\r\n'), newInitLF.replace(/\n/g, '\r\n'));
}

// 2) wireStepActions call with part
tryReplace(
  'wire call',
  'wireStepActions(projectId, partId, displayStep, user, body, project);',
  'wireStepActions(projectId, partId, displayStep, user, body, project, part);'
);

// 3) originalText before upload container
if (!tryReplace(
  'originalText',
  'uploadBtn.disabled = true;\n      var uploadContainer = uploadBtn.parentElement;',
  'uploadBtn.disabled = true;\n      var originalText = uploadBtn.textContent;\n      var uploadContainer = uploadBtn.parentElement;'
)) {
  tryReplace(
    'originalText-crlf',
    'uploadBtn.disabled = true;\r\n      var uploadContainer = uploadBtn.parentElement;',
    'uploadBtn.disabled = true;\r\n      var originalText = uploadBtn.textContent;\r\n      var uploadContainer = uploadBtn.parentElement;'
  );
}

// 4) save both ndaLink and ndaUrl (buildProjectFiles reads ndaUrl)
tryReplace(
  'ndaUrl',
  'ndaLink: ndaLink',
  'ndaLink: ndaLink, ndaUrl: ndaLink'
);

// 5) close modal when clicking overlay background
if (!t.includes('data-project-modal') || !t.includes('overlay click')) {
  // append overlay click-to-close after initPortal function start is complex; skip if already present
}

fs.writeFileSync(p, t, 'utf8');
console.log('changed:', t !== before);
console.log('bytes:', t.length);
