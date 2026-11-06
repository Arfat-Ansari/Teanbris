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

// 1) Real invoice template download
tryReplace(
  'invoice template link',
  `<a href="#" class="btn btn-ghost btn-sm" style="display:block; margin-bottom:0.5rem;" onclick="uiAlert('Template will be downloaded.')">Download Template</a>`,
  `<a href="docs/Teanbris_Studio_Invoice_Template.docx" download class="btn btn-ghost btn-sm" style="display:block; margin-bottom:0.5rem;">Download Template</a>`
);

// 2) Overlay / ESC close + hash tab deep-link after tab wiring
const tabsWired = `  // Tabs
  var tabs = document.querySelectorAll("[data-portal-tabs] .portal-tab");
  var panels = document.querySelectorAll(".portal-panel");
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      tabs.forEach(function (t) { t.classList.remove("active"); });
      panels.forEach(function (p) { p.classList.add("hidden"); });
      tab.classList.add("active");
      var panel = document.querySelector('[data-panel="' + tab.dataset.tab + '"]');
      if (panel) panel.classList.remove("hidden");
    });
  });
`;
const tabsWiredNew = `  // Tabs
  var tabs = document.querySelectorAll("[data-portal-tabs] .portal-tab");
  var panels = document.querySelectorAll(".portal-panel");
  function activateTab(name) {
    var found = false;
    tabs.forEach(function (tab) {
      var on = tab.dataset.tab === name;
      if (on) found = true;
      tab.classList.toggle("active", on);
    });
    panels.forEach(function (panel) {
      panel.classList.toggle("hidden", panel.dataset.panel !== name);
    });
    return found;
  }
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      activateTab(tab.dataset.tab);
      if (history.replaceState) history.replaceState(null, "", "#" + tab.dataset.tab);
    });
  });

  // Deep-link: #profile, #payments, #messages, etc.
  var hashTab = (location.hash || "").replace(/^#/, "");
  if (hashTab) activateTab(hashTab);

  // Banner shortcut to profile
  var bannerLink = banner && banner.querySelector("a");
  if (bannerLink) {
    bannerLink.addEventListener("click", function (e) {
      e.preventDefault();
      activateTab("profile");
      if (history.replaceState) history.replaceState(null, "", "#profile");
    });
  }

  // Close project modal on overlay click / Escape
  var projectModal = document.querySelector("[data-project-modal]");
  if (projectModal) {
    projectModal.addEventListener("click", function (e) {
      if (e.target === projectModal) {
        projectModal.hidden = true;
        document.body.classList.remove("menu-open");
      }
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && projectModal && !projectModal.hidden) {
      projectModal.hidden = true;
      document.body.classList.remove("menu-open");
    }
  });
`;
if (!tryReplace('tabs+modal chrome', tabsWired, tabsWiredNew)) {
  // try CRLF
  tryReplace(
    'tabs+modal chrome crlf',
    tabsWired.replace(/\n/g, '\r\n'),
    tabsWiredNew.replace(/\n/g, '\r\n')
  );
}

fs.writeFileSync(p, t, 'utf8');
console.log('changed:', t !== before);
