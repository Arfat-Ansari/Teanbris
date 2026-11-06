// Optional shared footer injector. Include AFTER styles.css on public pages:
//   <script src="site-chrome.js" defer></script>
// If the page already has a full .footer-top block, this is a no-op.
(function () {
  "use strict";

  var LINKEDIN = "https://www.linkedin.com/in/arfat-ansari-1851a0331/";

  function normalizeLinkedIn(root) {
    var links = root.querySelectorAll('a[href*="linkedin.com/in/arfat-ansari"]');
    links.forEach(function (a) {
      a.href = LINKEDIN;
      if (!a.getAttribute("rel")) a.setAttribute("rel", "noopener noreferrer");
      if (!a.getAttribute("target")) a.setAttribute("target", "_blank");
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    normalizeLinkedIn(document);
  });
})();
