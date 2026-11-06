// Shared helpers used by portal.js. These were referenced but never defined.
(function (global) {
  "use strict";

  function esc(value) {
    if (value === null || value === undefined) return "";
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fail(el, message) {
    if (!el) return;
    el.classList.add("error");
    el.classList.remove("success");
    el.textContent = message || "Something went wrong.";
  }

  function ok(el, message) {
    if (!el) return;
    el.classList.remove("error");
    el.classList.add("success");
    el.textContent = message || "";
  }

  function setBusy(form, busy) {
    if (!form) return;
    var controls = form.querySelectorAll("button, input, select, textarea");
    controls.forEach(function (el) {
      if (busy) {
        if (!el.dataset.wasDisabled) {
          el.dataset.wasDisabled = el.disabled ? "1" : "0";
        }
        el.disabled = true;
      } else {
        el.disabled = el.dataset.wasDisabled === "1";
        delete el.dataset.wasDisabled;
      }
    });
    form.classList.toggle("is-busy", !!busy);
  }

  function uiAlert(message) {
    return new Promise(function (resolve) {
      var existing = document.getElementById('teanbris-ui-alert-overlay');
      if (existing) existing.remove();

      var overlay = document.createElement('div');
      overlay.id = 'teanbris-ui-alert-overlay';
      overlay.style.cssText = 'position:fixed;inset:0;background:rgba(4,4,8,0.75);backdrop-filter:blur(8px);z-index:99999;display:flex;align-items:center;justify-content:center;padding:1.25rem;';

      var card = document.createElement('div');
      card.style.cssText = 'background:#0f1016;border:1px solid rgba(255,255,255,0.15);border-radius:16px;padding:1.5rem;max-width:440px;width:100%;box-shadow:0 24px 70px rgba(0,0,0,0.6);text-align:left;color:#fff;font-family:Inter,sans-serif;';

      var header = document.createElement('div');
      header.style.cssText = 'display:flex;align-items:center;gap:0.75rem;margin-bottom:0.85rem;';
      header.innerHTML = '<span style="display:inline-flex;width:32px;height:32px;border-radius:8px;background:rgba(255,255,255,0.08);align-items:center;justify-content:center;"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg></span><strong style="font-size:0.98rem;font-weight:600;font-family:Outfit,sans-serif;">Teanbris Portal</strong>';

      var body = document.createElement('div');
      body.style.cssText = 'color:rgba(255,255,255,0.8);font-size:0.88rem;line-height:1.55;margin-bottom:1.25rem;white-space:pre-wrap;';
      body.textContent = String(message || '');

      var footer = document.createElement('div');
      footer.style.cssText = 'display:flex;justify-content:flex-end;gap:0.5rem;';
      var btn = document.createElement('button');
      btn.style.cssText = 'background:#fff;color:#08090d;border:none;border-radius:8px;padding:0.55rem 1.35rem;font-size:0.85rem;font-weight:600;cursor:pointer;';
      btn.textContent = 'OK';
      btn.onclick = function() {
        overlay.remove();
        resolve();
      };

      footer.appendChild(btn);
      card.appendChild(header);
      card.appendChild(body);
      card.appendChild(footer);
      overlay.appendChild(card);
      document.body.appendChild(overlay);
      btn.focus();
    });
  }

  function uiPrompt(message, defaultValue) {
    return new Promise(function (resolve) {
      var existing = document.getElementById('teanbris-ui-prompt-overlay');
      if (existing) existing.remove();

      var overlay = document.createElement('div');
      overlay.id = 'teanbris-ui-prompt-overlay';
      overlay.style.cssText = 'position:fixed;inset:0;background:rgba(4,4,8,0.75);backdrop-filter:blur(8px);z-index:99999;display:flex;align-items:center;justify-content:center;padding:1.25rem;';

      var card = document.createElement('div');
      card.style.cssText = 'background:#0f1016;border:1px solid rgba(255,255,255,0.15);border-radius:16px;padding:1.5rem;max-width:440px;width:100%;box-shadow:0 24px 70px rgba(0,0,0,0.6);text-align:left;color:#fff;font-family:Inter,sans-serif;';

      var title = document.createElement('div');
      title.style.cssText = 'font-weight:600;font-size:0.95rem;margin-bottom:0.75rem;font-family:Outfit,sans-serif;';
      title.textContent = String(message || 'Please provide input:');

      var input = document.createElement('input');
      input.type = 'text';
      input.value = defaultValue || '';
      input.style.cssText = 'width:100%;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.2);border-radius:8px;padding:0.6rem 0.85rem;color:#fff;font-size:0.9rem;outline:none;margin-bottom:1.25rem;box-sizing:border-box;';

      var footer = document.createElement('div');
      footer.style.cssText = 'display:flex;justify-content:flex-end;gap:0.6rem;';

      var cancelBtn = document.createElement('button');
      cancelBtn.style.cssText = 'background:rgba(255,255,255,0.08);color:#fff;border:1px solid rgba(255,255,255,0.15);border-radius:8px;padding:0.5rem 1rem;font-size:0.85rem;cursor:pointer;';
      cancelBtn.textContent = 'Cancel';
      cancelBtn.onclick = function() {
        overlay.remove();
        resolve(null);
      };

      var confirmBtn = document.createElement('button');
      confirmBtn.style.cssText = 'background:#fff;color:#08090d;border:none;border-radius:8px;padding:0.5rem 1.25rem;font-size:0.85rem;font-weight:600;cursor:pointer;';
      confirmBtn.textContent = 'Submit';
      confirmBtn.onclick = function() {
        var val = input.value;
        overlay.remove();
        resolve(val);
      };

      footer.appendChild(cancelBtn);
      footer.appendChild(confirmBtn);
      card.appendChild(title);
      card.appendChild(input);
      card.appendChild(footer);
      overlay.appendChild(card);
      document.body.appendChild(overlay);
      input.focus();
    });
  }

  function logout() {
    if (typeof global.signOutUser === "function") {
      return global.signOutUser();
    }
    global.location.href = "/auth.html";
  }

  function initPush() {
    // Optional: no-op unless Notification API is available and permitted.
    if (!("Notification" in global)) return;
  }

  function buildNotifBell(user, profile) {
    var host = document.querySelector("[data-notif-bell-host]");
    if (!host) return;
    if (host.dataset.built === "1") return;
    host.dataset.built = "1";
    host.style.position = "relative";
    host.innerHTML =
      '<button type="button" class="btn btn-secondary" data-notif-btn aria-label="Notifications" aria-expanded="false" style="position:relative;padding:0.45rem 0.75rem;min-width:44px;min-height:44px;">' +
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: -2px;" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>' +
      '<span data-notif-count style="position:absolute;top:-5px;right:-5px;display:none;min-width:18px;height:18px;padding:0 4px;align-items:center;justify-content:center;border-radius:999px;background:#f97316;color:#071018;font-size:0.68rem;font-weight:800;"></span>' +
      '</button>' +
      '<section data-notif-panel hidden aria-label="Notifications" style="position:absolute;z-index:9000;top:calc(100% + 10px);right:0;width:min(390px,calc(100vw - 24px));max-height:min(70vh,560px);overflow:auto;background:#0f1118;border:1px solid rgba(255,255,255,.16);border-radius:14px;box-shadow:0 24px 70px rgba(0,0,0,.58);color:#fff;">' +
        '<div style="position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;background:#0f1118;border-bottom:1px solid rgba(255,255,255,.1);">' +
          '<strong style="font:600 .95rem Outfit,sans-serif;">Notifications</strong>' +
          '<button type="button" data-notif-mark-all style="border:0;background:transparent;color:#76d9f7;font:600 .76rem Inter,sans-serif;padding:8px;">Mark all read</button>' +
        '</div>' +
        '<div data-notif-list style="padding:8px;"><p style="padding:12px;color:rgba(255,255,255,.62);font-size:.82rem;">Loading updates…</p></div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 16px;border-top:1px solid rgba(255,255,255,.1);">' +
          '<span style="color:rgba(255,255,255,.55);font-size:.74rem;">In-app updates are always available here.</span>' +
          '<button type="button" data-enable-alerts style="border:1px solid rgba(255,255,255,.18);border-radius:8px;background:rgba(255,255,255,.06);color:#fff;padding:8px 10px;font:600 .74rem Inter,sans-serif;white-space:nowrap;">Enable browser alerts</button>' +
        '</div>' +
      '</section>';

    var button = host.querySelector('[data-notif-btn]');
    var panel = host.querySelector('[data-notif-panel]');
    var list = host.querySelector('[data-notif-list]');
    var count = host.querySelector('[data-notif-count]');
    var markAll = host.querySelector('[data-notif-mark-all]');
    var enableAlerts = host.querySelector('[data-enable-alerts]');
    var records = new Map();
    var readIds = new Set();
    var firstSnapshot = true;

    function formatTime(value) {
      try {
        var date = value && value.toDate ? value.toDate() : new Date(value || Date.now());
        return date.toLocaleString(undefined, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
      } catch (_) { return ''; }
    }

    function isAudienceMatch(item) {
      var audience = item.targetAudience || item.target || 'all';
      if (audience === 'all') return true;
      var type = String((profile && (profile.type || profile.role)) || '').toLowerCase();
      if (audience === 'speakers') return type === 'individual' || type === 'freelancer';
      if (audience === 'vendors') return type === 'vendor' || type === 'company';
      return true;
    }

    function render() {
      var items = Array.from(records.values())
        .filter(isAudienceMatch)
        .sort(function(a, b) {
          var at = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : new Date(a.createdAt || 0).getTime();
          var bt = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : new Date(b.createdAt || 0).getTime();
          return bt - at;
        });
      var unread = items.filter(function(item) { return !readIds.has(item.id); });
      count.textContent = unread.length > 99 ? '99+' : String(unread.length || '');
      count.style.display = unread.length ? 'inline-flex' : 'none';

      if (!items.length) {
        list.innerHTML = '<p style="padding:18px 12px;color:rgba(255,255,255,.62);font-size:.82rem;">No announcements yet.</p>';
        return;
      }

      list.innerHTML = items.slice(0, 40).map(function(item) {
        var unreadClass = readIds.has(item.id) ? '' : ' data-unread="true"';
        return '<article data-notif-id="' + esc(item.id) + '"' + unreadClass + ' style="display:grid;grid-template-columns:8px 1fr;gap:10px;padding:12px;border-radius:10px;background:' + (readIds.has(item.id) ? 'transparent' : 'rgba(118,217,247,.07)') + ';">' +
          '<span aria-hidden="true" style="width:7px;height:7px;margin-top:6px;border-radius:50%;background:' + (readIds.has(item.id) ? 'rgba(255,255,255,.22)' : '#76d9f7') + ';"></span>' +
          '<div><strong style="display:block;font-size:.84rem;line-height:1.35;">' + esc(item.title || 'Update') + '</strong>' +
          '<p style="margin:4px 0 6px;color:rgba(255,255,255,.72);font-size:.78rem;line-height:1.45;">' + esc(item.message || '') + '</p>' +
          '<time style="color:rgba(255,255,255,.42);font-size:.69rem;">' + esc(formatTime(item.createdAt)) + '</time></div></article>';
      }).join('');
    }

    async function markRead(id) {
      if (!id || readIds.has(id) || !global.db) return;
      readIds.add(id);
      render();
      await global.db.collection('notification-reads').doc(user.uid + '_' + id).set({
        userId: user.uid,
        notificationId: id,
        readAt: global.firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true }).catch(function(){});
    }

    button.addEventListener('click', function() {
      var open = panel.hidden;
      panel.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
      if (open) {
        panel.querySelector('[data-notif-mark-all]').focus({ preventScroll: true });
      }
    });

    document.addEventListener('click', function(event) {
      if (!panel.hidden && !host.contains(event.target)) {
        panel.hidden = true;
        button.setAttribute('aria-expanded', 'false');
      }
      var item = event.target.closest && event.target.closest('[data-notif-id]');
      if (item && host.contains(item)) markRead(item.dataset.notifId);
    });

    markAll.addEventListener('click', function() {
      Array.from(records.keys()).forEach(markRead);
    });

    enableAlerts.addEventListener('click', async function() {
      if (!("Notification" in global)) {
        enableAlerts.textContent = 'Not supported';
        enableAlerts.disabled = true;
        return;
      }
      var permission = await Notification.requestPermission();
      enableAlerts.textContent = permission === 'granted' ? 'Browser alerts on' : 'Permission not granted';
      enableAlerts.disabled = permission === 'granted';
    });

    if (!global.db) {
      list.innerHTML = '<p style="padding:18px 12px;color:#fca5a5;font-size:.82rem;">Notifications are temporarily unavailable.</p>';
      return;
    }

    global.db.collection('notification-reads').where('userId', '==', user.uid).limit(200).onSnapshot(function(snap) {
      readIds.clear();
      snap.forEach(function(doc) { readIds.add(doc.data().notificationId || doc.id.split('_').slice(1).join('_')); });
      render();
    });

    function watchTarget(target) {
      return global.db.collection('notifications').where('targetUserId', '==', target).limit(100).onSnapshot(function(snap) {
        snap.forEach(function(doc) {
          var item = doc.data();
          item.id = doc.id;
          records.set(doc.id, item);
          if (!firstSnapshot && !readIds.has(doc.id) && ('Notification' in global) && Notification.permission === 'granted') {
            try { new Notification(item.title || 'Teanbris Studio', { body: item.message || 'New update available.' }); } catch (_) {}
          }
        });
        render();
        firstSnapshot = false;
      }, function() { render(); });
    }

    watchTarget('all');
    watchTarget(user.uid);
    if (user.email) watchTarget(user.email);
  }

  function authHeader() {
    if (!global._auth || !global._auth.currentUser) {
      return Promise.resolve({});
    }
    return global._auth.currentUser.getIdToken().then(function (token) {
      return { Authorization: "Bearer " + token };
    });
  }

  global.esc = esc;
  global.fail = fail;
  global.ok = ok;
  global.setBusy = setBusy;
  global.uiAlert = uiAlert;
  global.uiPrompt = uiPrompt;
  global.logout = logout;
  global.initPush = initPush;
  global.buildNotifBell = buildNotifBell;
  global.authHeader = authHeader;
})(window);
