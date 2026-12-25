// Bigger text and stronger contrast, on every page. The choice stays in this browser. Runs in the head, so a page never flashes small first.
// The build turns every text size into calc(size * var(--big)), which is all "bigger" does.
(function () {
  'use strict';
  var KEY = 'yard-see-v1', D = document.documentElement, SIZE = [1, 1.2, 1.4], now = { big: 0, strong: false }, box = null, from = null;
  try { var was = JSON.parse(localStorage.getItem(KEY)); if (was) now = { big: SIZE[was.big] ? was.big : 0, strong: !!was.strong }; } catch (e) { /* start with the regular look */ }
  function put() { D.style.setProperty('--big', SIZE[now.big]); D.dataset.big = now.big; D.classList.toggle('strong', now.strong); dispatchEvent(new Event('resize')); }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(now)); } catch (e) { /* it lasts until the page closes */ } put(); }
  function make() {
    box = document.createElement('dialog'); box.id = 'seeBox'; box.setAttribute('aria-labelledby', 'h-see');
    box.innerHTML = '<h2 id="h-see" tabindex="-1">Text size and contrast</h2><fieldset><legend>Text size</legend>' + ['Regular', 'Bigger', 'Biggest'].map(function (t, i) { return '<label><input type="radio" name="seeBig" value="' + i + '"> <span style="font-size:' + 16 * SIZE[i] + 'px">' + t + '</span></label>'; }).join('') + '</fieldset><label><input type="checkbox" id="seeStrong"> Stronger contrast</label><p>We\'ll remember this in this browser. It works on every page here.</p><button type="button" class="btn primary" id="seeDone">Done</button>';
    document.body.appendChild(box);
    box.addEventListener('change', function (e) { if (e.target.name === 'seeBig') now.big = +e.target.value; else now.strong = e.target.checked; keep(); });
    box.querySelector('#seeDone').onclick = function () { box.close(); }; box.addEventListener('close', function () { if (from && document.contains(from)) from.focus(); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-see]'); if (!b) return; if (!box) make(); from = b;
    box.querySelector('[name=seeBig][value="' + now.big + '"]').checked = true; box.querySelector('#seeStrong').checked = now.strong; box.showModal(); box.querySelector('#h-see').focus();
  });
  put();
})();
