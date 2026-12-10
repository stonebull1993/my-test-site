/* WayHome Marketing: shared site script (menu, cookie choices, forms, copy buttons, search). */
(function () {
  'use strict';
  var EMAIL = 'contact@wayhomemarketing.com';
  // Paste a form service URL here (for example https://formspree.io/f/abcd1234) to send forms directly.
  // While it is empty, forms open the visitor's email app with the details filled in.
  var ENDPOINT = '';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function store(name) { try { var s = window[name]; s.getItem('x'); return s; } catch (e) { return null; } }
  var ls = store('localStorage'), ss = store('sessionStorage');
  function get(s, k) { try { return s ? s.getItem(k) : null; } catch (e) { return null; } }
  function set(s, k, v) { try { if (s) s.setItem(k, v); } catch (e) {} }

  // Screen-reader announcements
  var live = document.createElement('div');
  live.className = 'sr-live'; live.setAttribute('aria-live', 'polite');
  document.body.appendChild(live);
  function say(t) { live.textContent = ''; setTimeout(function () { live.textContent = t; }, 60); }

  // Mobile menu
  var mb = document.getElementById('menu-btn'), mn = document.getElementById('mnav');
  if (mb && mn) {
    var closeMenu = function () { mn.hidden = true; mb.setAttribute('aria-expanded', 'false'); mb.setAttribute('aria-label', 'Open menu'); };
    mb.addEventListener('click', function () {
      var open = mn.hidden; mn.hidden = !open;
      mb.setAttribute('aria-expanded', String(open)); mb.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (open) { var a = mn.querySelector('a'); if (a) a.focus(); }
    });
    mn.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mn.hidden) { closeMenu(); mb.focus(); } });
    var wide = matchMedia('(min-width: 861px)');
    if (wide.addEventListener) wide.addEventListener('change', function (e) { if (e.matches) closeMenu(); });
  }

  // Back to top
  var top = document.getElementById('to-top');
  if (top) {
    var onScroll = function () { top.classList.toggle('show', window.scrollY > 700); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    top.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      var s = document.querySelector('.skip'); if (s) s.focus({ preventScroll: true });
    });
  }

  // Reading progress bar on articles
  var bar = document.getElementById('progress');
  if (bar) {
    var art = document.querySelector('.doc') || document.body;
    var up = function () {
      var r = art.getBoundingClientRect(), total = r.height + art.offsetTop - window.innerHeight;
      var p = total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 1;
      bar.style.transform = 'scaleX(' + p + ')';
    };
    window.addEventListener('scroll', up, { passive: true }); window.addEventListener('resize', up); up();
  }

  // Copy buttons: data-copy="text" or data-copy="url" (this page's address)
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', '');
      t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
      try { document.execCommand('copy') ? res() : rej(); } catch (e) { rej(e); }
      document.body.removeChild(t);
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]'); if (!b) return;
    var text = b.getAttribute('data-copy') === 'url' ? location.href.split('#')[0] : b.getAttribute('data-copy');
    if (!b.dataset.label) b.dataset.label = b.textContent;
    copyText(text).then(function () {
      b.textContent = 'Copied'; b.classList.add('done'); say('Copied to clipboard');
      setTimeout(function () { b.textContent = b.dataset.label; b.classList.remove('done'); }, 2000);
    }, function () { say('Copy did not work. Select the text and copy it instead.'); });
  });

  // Campaign tags (utm_*) from the link that brought the visitor here.
  // Kept in this browser tab only, and sent to us only if the visitor submits a form.
  var KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
  var params = new URLSearchParams(location.search), utm = {}, anyUtm = false;
  KEYS.forEach(function (k) { var v = params.get(k); if (v) { utm[k] = v.slice(0, 100); anyUtm = true; } });
  if (anyUtm) { utm.landing_page = location.pathname; set(ss, 'wh-utm', JSON.stringify(utm)); }
  function getUtm() { try { return JSON.parse(get(ss, 'wh-utm') || '{}'); } catch (e) { return {}; } }

  // Cookie choices. No analytics is installed today; anything added later must wait for whConsent.analytics.
  var banner = document.getElementById('cookie');
  var gpc = navigator.globalPrivacyControl === true;
  window.whConsent = { analytics: false, choice: null };
  function apply(choice) {
    window.whConsent.choice = choice;
    window.whConsent.analytics = choice === 'all' && !gpc;
    try { document.dispatchEvent(new CustomEvent('wh:consent', { detail: window.whConsent })); } catch (e) {}
  }
  function showBanner(focus) {
    if (!banner) return; banner.hidden = false; document.body.classList.add('cookie-open');
    if (focus) { var f = banner.querySelector('button'); if (f) f.focus(); }
  }
  function hideBanner() { if (!banner) return; banner.hidden = true; document.body.classList.remove('cookie-open'); }
  var saved = get(ls, 'wh-consent');
  if (saved) apply(saved);
  else if (gpc) apply('essential');   // Global Privacy Control means "no" without asking
  else showBanner(false);
  if (banner) banner.addEventListener('click', function (e) {
    var b = e.target.closest('[data-consent]'); if (!b) return;
    var c = b.getAttribute('data-consent'); set(ls, 'wh-consent', c); apply(c); hideBanner();
    say(c === 'all' ? 'Analytics allowed. You can change this anytime in Cookie settings.' : 'Only essential storage will be used.');
  });
  document.addEventListener('click', function (e) { if (e.target.closest('[data-cookie-settings]')) showBanner(true); });

  // Forms: inline errors, loading state, success state
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var NICE = { name: 'Name', email: 'Email', community: 'Community', size: 'Number of communities', focus: 'Look at first',
    message: 'Message', consent: 'Agreed to be contacted', page: 'Sent from page' };
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }

  document.querySelectorAll('form.js-form').forEach(function (form, fi) {
    var wrap = form.parentNode, ok = wrap.querySelector('.form-ok');
    var alertBox = form.querySelector('.form-error');
    if (!alertBox) { alertBox = el('div', 'form-error'); alertBox.setAttribute('role', 'alert'); alertBox.hidden = true; form.insertBefore(alertBox, form.firstChild); }
    var btn = form.querySelector('button[type=submit]'), bt = btn.querySelector('.b-t'), label = bt.textContent;
    var fields = [].slice.call(form.querySelectorAll('[required]'));
    function errFor(f) { var l = f.closest('label'); return (l && l.querySelector('.err')) || form.querySelector('.err'); }
    function valid(f) {
      if (f.type === 'checkbox') return f.checked;
      var v = f.value.trim(); if (!v) return false;
      return f.type !== 'email' || EMAIL_RE.test(v);
    }
    function check(f) {
      var good = valid(f), e = errFor(f);
      f.setAttribute('aria-invalid', good ? 'false' : 'true');
      if (e) { if (!e.id) e.id = 'err-' + fi + '-' + fields.indexOf(f); e.hidden = good; }
      if (good) f.removeAttribute('aria-describedby'); else if (e) f.setAttribute('aria-describedby', e.id);
      return good;
    }
    fields.forEach(function (f) {
      f.addEventListener(f.type === 'checkbox' ? 'change' : 'input', function () { if (f.getAttribute('aria-invalid') === 'true') check(f); });
      f.addEventListener('blur', function () { if (f.value && f.type !== 'checkbox') check(f); });
    });
    function reset() { btn.disabled = false; btn.classList.remove('loading'); bt.textContent = label; }
    function success(title, lines, showEmail) {
      ok.textContent = '';
      var ic = el('span', 'ok-ic'); ic.setAttribute('aria-hidden', 'true'); ic.textContent = '✓'; ok.appendChild(ic);
      ok.appendChild(el('h3', '', title));
      lines.forEach(function (t) { ok.appendChild(el('p', '', t)); });
      if (showEmail) {
        var p = el('p', '', 'Email app didn’t open? Write to us at ');
        var a = el('a', '', EMAIL); a.href = 'mailto:' + EMAIL; p.appendChild(a);
        var c = el('button', 'copy', 'Copy'); c.type = 'button'; c.setAttribute('data-copy', EMAIL); c.setAttribute('aria-label', 'Copy email address');
        p.appendChild(c); ok.appendChild(p);
      }
      form.hidden = true; ok.hidden = false; ok.focus();
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = fields.filter(function (f) { return !check(f); });
      if (bad.length) {
        alertBox.textContent = bad.length === 1 ? 'Please fix the highlighted field.' : 'Please fix the ' + bad.length + ' highlighted fields.';
        alertBox.hidden = form.id === 'news-form'; bad[0].focus(); return;
      }
      alertBox.hidden = true;
      var data = new FormData(form);
      if (data.get('website_url')) return;          // spam bots fill the hidden field
      data.delete('website_url');
      var u = getUtm(); Object.keys(u).forEach(function (k) { data.append(k, u[k]); });
      data.append('page', location.pathname);
      var isNews = form.id === 'news-form', who = (data.get('name') || '').toString().split(' ')[0];
      btn.disabled = true; btn.classList.add('loading'); bt.textContent = isNews ? 'Subscribing…' : 'Sending…';

      if (!ENDPOINT) {
        var lines = [];
        data.forEach(function (v, k) { lines.push((NICE[k] || k) + ': ' + (k === 'consent' ? 'Yes' : v)); });
        if (isNews) lines.unshift('Please add me to the monthly newsletter.');
        var href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(form.getAttribute('data-kind')) + '&body=' + encodeURIComponent(lines.join('\n'));
        setTimeout(function () {
          location.href = href;
          reset();
          success(isNews ? 'Almost done: press Send in your email' : 'Almost done: press Send in your email',
            [isNews ? 'We opened your email app with a signup message. Press Send and we’ll add you to the list.'
                    : 'We opened your email app with your request filled in. Press Send there and we’ll get back to you about your free assessment.'], true);
        }, 450);
        return;
      }
      data.set('_subject', form.getAttribute('data-kind'));
      fetch(ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error('send failed'); reset();
          success(isNews ? 'You’re subscribed' : 'Thanks' + (who ? ', ' + who : '') + '. Your request is on its way.',
            [isNews ? 'Watch for our next monthly email. You can unsubscribe anytime.' : 'We’ll reply by email to set up your free assessment.'], false); })
        .catch(function () {
          reset(); alertBox.textContent = '';
          alertBox.appendChild(document.createTextNode('We couldn’t send that. Please try again, or email us at '));
          var a = el('a', '', EMAIL); a.href = 'mailto:' + EMAIL; alertBox.appendChild(a); alertBox.appendChild(document.createTextNode('.'));
          alertBox.hidden = false;
        });
    });
  });

  // Site search (blog page)
  var sIn = document.getElementById('site-search'), idxEl = document.getElementById('search-index');
  if (sIn && idxEl) {
    var idx = JSON.parse(idxEl.textContent), list = document.getElementById('search-results'),
        cnt = document.getElementById('search-count'), grid = document.getElementById('post-list');
    var run = function () {
      var q = sIn.value.trim().toLowerCase();
      list.textContent = '';
      if (!q) { list.hidden = true; grid.hidden = false; cnt.textContent = ''; return; }
      var words = q.split(/\s+/);
      var hits = idx.filter(function (it) { var hay = (it.t + ' ' + it.k + ' ' + it.x).toLowerCase(); return words.every(function (w) { return hay.indexOf(w) > -1; }); }).slice(0, 15);
      hits.forEach(function (h) {
        var li = el('li'), a = el('a', '', h.t); a.href = h.u;
        li.appendChild(el('span', '', h.k)); li.appendChild(a);
        li.appendChild(el('p', '', h.x.length > 160 ? h.x.slice(0, 157) + '…' : h.x));
        list.appendChild(li);
      });
      list.hidden = !hits.length; grid.hidden = true;
      cnt.textContent = hits.length ? hits.length + (hits.length === 1 ? ' result' : ' results') + ' for “' + sIn.value.trim() + '”'
                                    : 'No results for “' + sIn.value.trim() + '”. Try “reviews”, “AI” or “leads”, or email ' + EMAIL + '.';
    };
    var t; sIn.addEventListener('input', function () { clearTimeout(t); t = setTimeout(run, 120); });
    sIn.form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    var q0 = params.get('q'); if (q0) { sIn.value = q0.slice(0, 80); run(); }
  }
})();
