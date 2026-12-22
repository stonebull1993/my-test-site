/* WayHome Marketing: home page interactions. */
// Story animations: reveal sections as they scroll into view; count-up and calendar chips run once.
  (function () {
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window) || reduce) { els.forEach(function (e) { e.classList.add('in'); }); }
    else {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.classList.add('in'); io.unobserve(e.target);
          var c = e.target.querySelector('.count');
          if (c) { var to = +c.dataset.to, n = 0; c.textContent = '0'; var t = setInterval(function () { c.textContent = ++n; if (n >= to) clearInterval(t); }, 70); }
        });
      }, { threshold: 0.25 });
      els.forEach(function (e) { io.observe(e); });
    }
    // phone video plays only while visible; a pause/play button (F-04) lets visitors stop it
    var pv = document.querySelector('.phone-vid'), pt = document.getElementById('phone-toggle');
    var saver = navigator.connection && navigator.connection.saveData;
    var PAUSE_ICON = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect x="2" y="1" width="3.5" height="12" rx="1" fill="currentColor"/><rect x="8.5" y="1" width="3.5" height="12" rx="1" fill="currentColor"/></svg>';
    var PLAY_ICON = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11l9-5.5z" fill="currentColor"/></svg>';
    if (pv) {
      var userPaused = false, visible = false;
      function paint() {
        if (!pt) return;
        var stopped = userPaused;   // "paused" state of the control = visitor chose to stop it
        pt.innerHTML = stopped ? PLAY_ICON : PAUSE_ICON;
        pt.setAttribute('aria-pressed', stopped ? 'true' : 'false');
        pt.setAttribute('aria-label', stopped ? 'Play phone video' : 'Pause phone video');
      }
      if (!reduce && !saver) {
        if (pt) {
          pt.hidden = false;
          pt.addEventListener('click', function () {
            if (userPaused) { userPaused = false; if (visible) { var p = pv.play(); if (p) p.catch(function () {}); } }
            else { userPaused = true; pv.pause(); }
            paint();
          });
        }
        if ('IntersectionObserver' in window) {
          new IntersectionObserver(function (es) { es.forEach(function (e) {
            visible = e.isIntersecting;
            if (e.isIntersecting) { if (!userPaused) { var p = pv.play(); if (p) p.catch(function () {}); } } else pv.pause();
          }); }, { threshold: 0.3 }).observe(pv);
        } else { visible = true; var p0 = pv.play(); if (p0) p0.catch(function () {}); }
      }
      // With reduced motion or data saver the video never auto-plays, so the button stays hidden (same as #hero-toggle).
      paint();
    }
  })();

  // Background videos: play only if the visitor hasn't asked for reduced motion; a button pauses them.
  (function () {
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var saver = navigator.connection && navigator.connection.saveData;
    var PAUSE = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect x="2" y="1" width="3.5" height="12" rx="1" fill="currentColor"/><rect x="8.5" y="1" width="3.5" height="12" rx="1" fill="currentColor"/></svg>';
    var PLAY = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11l9-5.5z" fill="currentColor"/></svg>';
    function setup(v, btn, lazy) {
      if (!v || !btn || reduce || saver) return;
      var userPaused = false;
      function start() { var p = v.play(); if (p) p.catch(function () {}); }
      btn.hidden = false;
      btn.addEventListener('click', function () {
        if (v.paused) { userPaused = false; start(); btn.innerHTML = PAUSE; btn.setAttribute('aria-label', 'Pause video'); }
        else { userPaused = true; v.pause(); btn.innerHTML = PLAY; btn.setAttribute('aria-label', 'Play video'); }
      });
      if (!('IntersectionObserver' in window)) { start(); return; }
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { if (!userPaused) start(); } else v.pause(); });
      }, { threshold: 0.25 }).observe(v);
    }
    setup(document.getElementById('hero-video'), document.getElementById('hero-toggle'));
    setup(document.getElementById('intro-video'), document.getElementById('intro-toggle'));
  })();

  // Touch screens have no hover: tapping a service card flips it.
  if (matchMedia('(hover: none)').matches) {
    document.querySelectorAll('.svc-card').forEach(function (c) {
      c.querySelector('.hint-t').textContent = "Tap for details";
      c.addEventListener('click', function (e) { if (e.target.closest('a')) return; c.classList.toggle('flipped'); });
    });
  }

  // Service cards prefill the contact message with the service they asked about.
  document.querySelectorAll('[data-interest]').forEach(function (a) {
    a.addEventListener('click', function () {
      var m = document.querySelector('#contact-form textarea');
      if (m && (!m.value || m.value.indexOf("I'm interested in") === 0)) m.value = "I'm interested in " + a.dataset.interest + '.';
    });
  });

  // Assessment cards pre-select what to look at first in the contact form.
  document.querySelectorAll('[data-focus]').forEach(function (a) {
    a.addEventListener('click', function () { var s = document.getElementById('focus'); if (s) s.value = a.dataset.focus; });
  });

  // Vacancy calculator: sliders and number boxes stay in sync; results update as you type.
  (function () {
    var ids = ['rent', 'beds', 'vac', 'days'], usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }),
        num = new Intl.NumberFormat('en-US');
    function val(id) { var v = parseFloat(document.getElementById(id).value); return isFinite(v) && v > 0 ? v : 0; }
    function $(id) { return document.getElementById(id); }
    var last = 0;
    function calc() {
      var rent = val('rent'), beds = val('beds'), vac = val('vac'), days = val('days');
      var daily = rent * 12 / 365, emptyDays = vac * days, capacity = beds * 365;
      var lost = emptyDays * daily; last = lost;
      $('out-year').textContent = usd.format(lost);
      $('out-month').textContent = usd.format(lost / 12);
      $('out-days').textContent = num.format(Math.round(emptyDays));
      $('out-occ').textContent = capacity ? Math.max(0, (1 - emptyDays / capacity) * 100).toFixed(1) + '%' : 'n/a';
      $('out-bed').textContent = beds ? usd.format(lost / beds) : '$0';
      $('out-5').textContent = usd.format(lost * 5);
      $('out-save').textContent = usd.format(vac * Math.min(days, 15) * daily) + ' a year';
      $('out-warn').hidden = !(capacity && emptyDays > capacity);
    }
    ids.forEach(function (id) {
      var box = $(id), slider = $(id + '-r');
      slider.addEventListener('input', function () { box.value = slider.value; calc(); });
      box.addEventListener('input', function () { slider.value = box.value; calc(); });
    });
    $('calc-cta').addEventListener('click', function () {
      var msg = document.querySelector('#contact-form textarea');
      if (msg && !msg.value) msg.value = 'Our vacancy calculator estimate: ' + usd.format(last) + ' a year in empty-room revenue (' +
        val('beds') + ' beds, ' + val('vac') + ' vacancies a year, ' + val('days') + ' days empty, ' + usd.format(val('rent')) + ' average rent). We would like help filling rooms faster.';
    });
    calc();
  })();

  // Accordion: one open at a time; swaps the example card beside it.
  (function () {
    var btns = document.querySelectorAll('#acc button'), views = document.querySelectorAll('.card .view');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (o) {
          var open = o === b; o.setAttribute('aria-expanded', open);
          document.getElementById(o.getAttribute('aria-controls')).hidden = !open;
        });
        views.forEach(function (v) { v.hidden = v.dataset.v !== b.dataset.view; });
      });
    });
  })();

  // Story carousel: arrows, dots and swipe all scroll the same track.
  (function () {
    var track = document.getElementById('track'), slides = track.querySelectorAll('.slide'),
        dots = document.querySelectorAll('#dots button'), cur = 0;
    function go(i) {
      i = (i + slides.length) % slides.length;
      var s = slides[i];
      track.scrollTo({ left: s.offsetLeft - (track.clientWidth - s.clientWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    function mark(i) {
      cur = i;
      slides.forEach(function (s, k) { s.classList.toggle('on', k === i); });
      dots.forEach(function (d, k) { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    }
    var t; track.addEventListener('scroll', function () {
      clearTimeout(t); t = setTimeout(function () {
        var mid = track.scrollLeft + track.clientWidth / 2, best = 0, bd = 1e9;
        slides.forEach(function (s, k) { var d = Math.abs(s.offsetLeft + s.clientWidth / 2 - mid); if (d < bd) { bd = d; best = k; } });
        mark(best);
      }, 80);
    });
    document.getElementById('prev').onclick = function () { go(cur - 1); };
    document.getElementById('next').onclick = function () { go(cur + 1); };
    dots.forEach(function (d, k) { d.onclick = function () { go(k); }; });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
    });
  })();
