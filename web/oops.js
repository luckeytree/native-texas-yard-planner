// When something breaks that nothing else caught, say so in plain words. On every page, and first in the head, so it also catches a page that never finishes starting.
// Nothing is sent on its own. The details leave the device only if the person copies them, opens the report form, or presses Send on a copy that has tell.js, so they never hold a yard, a name or an address.
(function () {
  'use strict';
  var SOURCE = '/*SOURCE*/', BUILD = '/*STAMP*/', MAX = 3, shown = 0, last = '', count = 0, box = null, text = '', from = null;
  function tidy(s) {
    return String(s || '').slice(0, 1500).replace(/(?:https?|file|blob):[^\s)]*?([\w.-]*)(?:[?#][^\s)]*?)?((?::\d+){0,2})(?=[\s)]|$)/g, '$1$2') // web addresses can hold a whole shared design, so only the file name stays
      .replace(/(JSON[^\n]*?)(?:\.\.\.|")[^\n]*/g, '$1...').replace(/(Unexpected (?:token|non-whitespace)[^\n]{0,14})[^\n]*/g, '$1').replace(/(["'`])((?:(?!\1)[^\n]){1,400})\1/g, function (a, q, t) { return /^[\w$#.-]{1,24}$/.test(t) ? a : q + '...' + q; }).replace(/-?\d+\.\d{3,}/g, '#');
  }
  function notes(name, stack) {
    return ['Page: ' + (location.pathname.split('/').pop() || 'index.html') + ' (version ' + BUILD + ')', 'Problem: ' + name, 'Where: ' + (stack || 'not known'), 'Browser: ' + navigator.userAgent, 'Window: ' + innerWidth + ' by ' + innerHeight].join('\n');
  }
  var UNSAFE = { say: 'Your last changes may not be saved. Save your yards to a file before you reload.', file: true };
  function safe() { // what's true about the yard right now, in one line. { say, stuck, file }
    var map = !!document.getElementById('homeBox') || /yard-map\.html$/.test(location.pathname), raw = null, ok = false; if (!map) return { say: 'Reloading the page usually fixes it.' };
    if (window.YardSaved) { try { var is = window.YardSaved(); return is === 'visiting' ? { say: 'Your own yard is safe. Changes to a tutorial, sample or shared yard aren\'t saved. Reloading the page usually fixes this.' } : is ? { say: 'Your yard is saved. Reloading the page usually fixes this.' } : UNSAFE; } catch (e) { return UNSAFE; } }
    try { raw = localStorage.getItem('yardMap'); ok = !!raw && Array.isArray(JSON.parse(raw).objs); } catch (e) { ok = false; }
    var aside = ok && !!window.YardCopies; return { say: ok ? 'Your saved yard is still in this browser.' + (aside ? ' If reloading doesn\'t help, choose Set this yard aside. You\'ll start with an empty map, and we\'ll keep the old yard as a file you can save. It may not open here again.' : '') : 'Reloading the page usually fixes it.', stuck: aside };
  }
  function close() { if (!box) return; box.remove(); box = null; if (from && document.contains(from)) from.focus(); }
  function show() {
    var T = window.YardTell; if (!document.body) { addEventListener('DOMContentLoaded', show, { once: true }); return; }
    var s = safe(), top = document.querySelector('dialog:modal'), at = document.activeElement; if (!box) { from = at && at !== document.body ? at : null; box = document.createElement('div'); box.id = 'oops'; box.setAttribute('role', 'alert'); }
    box.innerHTML = '<p><strong>Something on this page stopped working.</strong> <span id="oopsSay"></span></p><div class="oopsRow"><button type="button" id="oopsLoad">Reload the page</button>' + (s.file && window.YardFile ? '<button type="button" id="oopsFile">Save my yards</button>' : '') + (s.stuck ? '<button type="button" id="oopsAside">Set this yard aside</button>' : '') + '<button type="button" id="oopsShut">Close</button></div>' +
      '<details><summary>Report this problem</summary><p>This is everything the report holds. We leave out your yard. Check that your address isn\'t in it.</p><pre tabindex="0"></pre>' + (T ? '<label for="oopsSaid">What were you doing? You can leave this blank.</label><textarea id="oopsSaid" rows="2" maxlength="1000"></textarea>' : '') + '<div class="oopsRow">' + (T ? '<button type="button" id="oopsSend">Send this report</button>' : '') + '<button type="button" id="oopsCopy">Copy the details</button>' + (SOURCE ? '<a target="_blank" rel="noopener noreferrer">Open a report on GitHub</a>' : '') + '</div>' + (SOURCE ? '<p>' + (T ? 'GitHub needs a free account' : 'You\'ll need a free GitHub account') + ', and anyone can read what you post there.</p>' : '') + '<p id="oopsDid" role="status"></p></details>';
    box.querySelector('#oopsSay').textContent = s.say; box.querySelector('pre').textContent = text; var a = box.querySelector('a'); if (a) a.href = SOURCE + '/issues/new?template=something-broke.yml&details=' + encodeURIComponent(text);
    box.querySelector('#oopsLoad').onclick = function () { location.reload(); }; box.querySelector('#oopsShut').onclick = close;
    box.querySelector('#oopsCopy').onclick = function () { var did = box.querySelector('#oopsDid'), pre = box.querySelector('pre'); Promise.resolve().then(function () { return navigator.clipboard.writeText(text); }).then(function () { did.textContent = 'Copied.'; }, function () { getSelection().selectAllChildren(pre); did.textContent = 'We couldn\'t copy it. It\'s highlighted, so you can copy it yourself.'; }); };
    if (T) box.querySelector('#oopsSend').onclick = function () { var b = this, did = box.querySelector('#oopsDid'); b.disabled = true; did.textContent = 'Sending...'; T.report(text, box.querySelector('#oopsSaid').value).then(function () { did.textContent = 'Sent. Thank you.'; }, function () { b.disabled = false; did.textContent = 'It didn\'t send. Check your connection and try again, or copy the details.'; }); };
    if (box.querySelector('#oopsFile')) box.querySelector('#oopsFile').onclick = function () { try { window.YardFile(); box.querySelector('#oopsSay').textContent = 'Look for my-yards.json in your downloads. If it\'s there, you can reload the page.'; } catch (e) { box.querySelector('#oopsSay').textContent = 'The file couldn\'t be saved. Leave this page open and take a picture of your plan.'; } };
    if (s.stuck) box.querySelector('#oopsAside').onclick = function () { // the page can't start with this yard, so keep it as a copy and start without it
      var raw = localStorage.getItem('yardMap'); window.YardCopies.put({ name: 'Damaged', text: raw, broken: true }).then(function (ok) { if (ok) { localStorage.removeItem('yardMap'); try { sessionStorage.setItem('yardAside', '1'); } catch (e) { /* then the map just says the yard is missing */ } location.reload(); } else box.querySelector('#oopsSay').textContent = 'It couldn\'t be copied, so we left it where it is. Try again after closing other tabs.'; });
    };
    (top || document.body).appendChild(box); // a page behind an open dialog can't be clicked, so sit inside the dialog
    if (top) top.addEventListener('close', function () { if (box) document.body.appendChild(box); }, { once: true });
  }
  function caught(e, where) {
    var name = tidy(e && (e.message !== undefined ? (e.name || 'Error') + ': ' + e.message : e)) || 'not known', stack = e && e.stack || where || '';
    if (/ResizeObserver loop/.test(name) || (e && e.name === 'AbortError') || /(?:^|[\s(@])(?:chrome|moz|safari-web|webkit-masked)?-?extension:/.test(stack + ' ' + where) || /^Script error\.?$/.test(name)) return; // the browser's own chatter, or an add-on's
    if (name === last) { count++; return; } if (shown >= MAX) return; shown++; last = name; count = 1;
    text = notes(name, tidy(stack).split('\n').map(function (l) { return l.trim(); }).filter(function (l) { return l && l.indexOf(name) < 0; }).slice(0, 4).join(' < ')); if (window.YardTell) window.YardTell.broke((location.pathname.split('/').pop() || 'index').replace(/\.html$/, '')); show();
  }
  addEventListener('error', function (e) { if (e.target && e.target !== window) return; caught(e.error || e.message, (e.filename || '') + ':' + e.lineno + ':' + e.colno); });
  addEventListener('unhandledrejection', function (e) { caught(e.reason, ''); });
})();
