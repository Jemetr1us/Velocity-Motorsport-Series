/* VWS motion layer. Self-contained: needs no changes to app.js.
   - Lights-out intro once per session, then the hero entrance
   - Rows/cards stagger in when a board renders after a click (not on live refreshes)
   - Hero stats count up
   Fails safe: if anything goes wrong, content is revealed after 4.5s. */
(function () {
  'use strict';
  var root = document.documentElement;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  /* ---------- go-signal: reveals the hero and runs queued work ---------- */
  var queue = [], went = false;
  function go() {
    if (went) return;
    went = true;
    root.classList.remove('vm-pending');
    root.classList.add('vm-go');
    queue.splice(0).forEach(function (fn) { try { fn(); } catch (e) {} });
  }
  function whenGo(fn) { went ? fn() : queue.push(fn); }

  var seen = false;
  try { seen = sessionStorage.getItem('vm-intro') === '1'; } catch (e) {}
  var h = location.hash;
  var doIntro = !seen && (!h || h === '#' || h === '#home');

  if (doIntro) {
    root.classList.add('vm-pending');
    setTimeout(go, 4500); // safety net
  } else {
    go();
  }

  /* ---------- accent colour: borrow it from the site's .yellow ---------- */
  function readAccent() {
    var y = document.querySelector('.yellow');
    if (y) root.style.setProperty('--vm-accent', getComputedStyle(y).color);
  }

  /* ---------- lights-out intro ---------- */
  function runIntro() {
    try { sessionStorage.setItem('vm-intro', '1'); } catch (e) {}
    var o = document.createElement('div');
    o.className = 'vm-intro';
    o.setAttribute('aria-hidden', 'true');
    o.innerHTML = '<div class="vm-gantry">' + new Array(6).join('<span class="vm-light"></span>') + '</div>';
    var streak = document.createElement('div');
    streak.className = 'vm-streak';
    document.body.appendChild(o);
    document.body.appendChild(streak);

    var lights = o.querySelectorAll('.vm-light'), gantry = o.firstChild, timers = [], done = false;
    function at(ms, fn) { timers.push(setTimeout(fn, ms)); }

    for (var i = 0; i < lights.length; i++) (function (n) {
      at(150 + n * 220, function () { lights[n].classList.add('on'); });
    })(i);

    var out = 150 + 4 * 220 + 650;           // hold, then lights out
    at(out, function () { gantry.classList.add('out'); streak.classList.add('run'); });
    at(out + 40, function () { o.classList.add('leave'); go(); });
    at(out + 800, cleanup);

    function cleanup() {
      done = true;
      if (o.parentNode) o.parentNode.removeChild(o);
      if (streak.parentNode) streak.parentNode.removeChild(streak);
    }
    function skip() {                         // click or any key skips
      if (done) return;
      timers.forEach(clearTimeout);
      go();
      cleanup();
    }
    o.addEventListener('click', skip);
    addEventListener('keydown', skip, { once: true });
  }

  /* ---------- stagger boards in after a user action ---------- */
  var lastInteract = 0;
  ['click', 'keydown', 'touchstart'].forEach(function (ev) {
    addEventListener(ev, function () { lastInteract = Date.now(); }, true);
  });
  addEventListener('hashchange', function () { lastInteract = Date.now(); });

  var BOARDS = ['#stBoard', '#resBoard', '#seriesCards', '#champBoard', '#tmGrid',
                '#tfBoard', '#rpBoard', '#hhBoard', '#newsBoard'];
  var seenBoard = new WeakSet(), stamped = new WeakSet();

  function stagger(c) {
    if (c.offsetParent === null) return;      // hidden page: let the page fade cover it
    var rows = c.querySelectorAll('tbody tr, .row');
    rows = rows.length ? Array.prototype.slice.call(rows) : Array.prototype.slice.call(c.children);
    var fresh = rows.filter(function (r) { return !stamped.has(r); });
    if (!fresh.length) return;
    fresh.forEach(function (r) { stamped.add(r); });
    var first = !seenBoard.has(c);
    seenBoard.add(c);
    // animate the first render, or a render right after the user clicked something.
    // live data refreshes are left alone so nothing flickers.
    if (!(first || Date.now() - lastInteract < 1500)) return;
    fresh.slice(0, 16).forEach(function (r, i) {
      r.style.setProperty('--i', i);
      r.classList.remove('vm-row');
      void r.offsetWidth;                     // restart if re-stamped
      r.classList.add('vm-row');
    });
  }

  function watchBoards() {
    BOARDS.forEach(function (sel) {
      var c = document.querySelector(sel);
      if (!c) return;
      var queued = false;
      new MutationObserver(function () {
        if (queued) return;
        queued = true;
        requestAnimationFrame(function () { queued = false; stagger(c); });
      }).observe(c, { childList: true, subtree: true });
    });
  }

  /* ---------- hero stats count up (first render only) ---------- */
  function watchStats() {
    var c = document.getElementById('heroStats');
    if (!c) return;
    var finished = false;
    var mo = new MutationObserver(function () {
      if (finished) return;
      var leaves = Array.prototype.filter.call(c.querySelectorAll('*'), function (el) {
        return !el.children.length && /^\d[\d,]*/.test(el.textContent.trim());
      });
      if (!leaves.length) return;
      finished = true;
      mo.disconnect();
      leaves.forEach(function (el) {
        var m = el.textContent.trim().match(/^(\d[\d,]*)([\s\S]*)$/);
        var end = parseInt(m[1].replace(/,/g, ''), 10), tail = m[2], commas = m[1].indexOf(',') > -1;
        function fmt(n) { return (commas ? n.toLocaleString('en-US') : String(n)) + tail; }
        el.textContent = fmt(0);
        whenGo(function () {
          var t0 = performance.now(), dur = 1300;
          (function tick(t) {
            var p = Math.min((t - t0) / dur, 1);
            el.textContent = fmt(Math.round(end * (1 - Math.pow(1 - p, 3))));
            if (p < 1) requestAnimationFrame(tick);
          })(t0);
        });
      });
    });
    mo.observe(c, { childList: true, subtree: true });
  }

  function init() {
    readAccent();
    addEventListener('load', readAccent);
    watchBoards();
    watchStats();
    if (doIntro && !went) runIntro();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
