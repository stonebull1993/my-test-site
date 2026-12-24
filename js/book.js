/* WayHome Marketing: slide-in "Book a free assessment" card.
   Shows once the visitor has been on the page 15 seconds or scrolled 35% (whichever comes first),
   desktop and tablet only. Closing it is remembered for this browser tab only (sessionStorage key wh-book-closed). */
(function () {
  'use strict';

  // Paste the booking calendar link here (https:// only) when one is ready.
  // While it is empty, each day opens the homepage contact form, where the visitor can ask for that day.
  const MEETINGS_URL = '';

  var KEY = 'wh-book-closed';
  var DELAY_MS = 15000;
  var SCROLL_SHARE = 0.35;
  var desktop = matchMedia('(min-width: 768px)');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function closed() {
    try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }
  function rememberClosed() {
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
  }
  if (closed()) return;

  // ---- Next 5 business days (skips weekends and US federal holidays, including observed dates) ----
  function nthWeekday(year, month, weekday, n) {
    var d = new Date(year, month, 1);
    d.setDate(1 + (weekday - d.getDay() + 7) % 7 + (n - 1) * 7);
    return d;
  }
  function lastWeekday(year, month, weekday) {
    var d = new Date(year, month + 1, 0);
    d.setDate(d.getDate() - (d.getDay() - weekday + 7) % 7);
    return d;
  }
  function key(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function holidays(year) {
    var set = {};
    function add(d) { set[key(d)] = true; }
    function fixed(month, day) {
      var d = new Date(year, month, day);
      add(d);
      // Saturday holidays are observed on Friday, Sunday holidays on Monday.
      if (d.getDay() === 6) add(new Date(year, month, day - 1));
      if (d.getDay() === 0) add(new Date(year, month, day + 1));
    }
    fixed(0, 1);                       // New Year's Day
    add(nthWeekday(year, 0, 1, 3));    // Birthday of Martin Luther King, Jr.
    add(nthWeekday(year, 1, 1, 3));    // Washington's Birthday (Presidents' Day)
    add(lastWeekday(year, 4, 1));      // Memorial Day
    fixed(5, 19);                      // Juneteenth
    fixed(6, 4);                       // Independence Day
    add(nthWeekday(year, 8, 1, 1));    // Labor Day
    add(nthWeekday(year, 9, 1, 2));    // Columbus Day
    fixed(10, 11);                     // Veterans Day
    add(nthWeekday(year, 10, 4, 4));   // Thanksgiving Day
    fixed(11, 25);                     // Christmas Day
    return set;
  }
  function isBusinessDay(d, cache) {
    var wd = d.getDay();
    if (wd === 0 || wd === 6) return false;
    var y = d.getFullYear();
    if (!cache[y]) cache[y] = holidays(y);
    // New Year's Day on a Saturday is observed on December 31 of the year before.
    if (!cache[y + 1]) cache[y + 1] = holidays(y + 1);
    return !cache[y][key(d)] && !cache[y + 1][key(d)];
  }
  function nextBusinessDays(from, count) {
    var out = [], cache = {}, d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    while (out.length < count) {
      d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
      if (isBusinessDay(d, cache)) out.push(d);
    }
    return out;
  }

  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var WD_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MO_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function shortLabel(d) { return WD[d.getDay()] + ', ' + MO[d.getMonth()] + ' ' + d.getDate(); }
  function longLabel(d) { return WD_LONG[d.getDay()] + ', ' + MO_LONG[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear(); }

  function meetingsUrl() {
    if (!MEETINGS_URL) return '';
    try { var u = new URL(MEETINGS_URL, location.href); return u.protocol === 'https:' ? u.href : ''; } catch (e) { return ''; }
  }
  function hrefFor(message) {
    var m = meetingsUrl();
    if (m) return m;
    return 'index.html?message=' + encodeURIComponent(message) + '#contact';
  }
  function homeContact() {
    var contact = document.getElementById('contact');
    return contact && contact.tagName === 'SECTION' ? contact : null;
  }
  function goToContact(e) {
    var contact = homeContact();
    if (!contact) return;
    e.preventDefault();
    contact.setAttribute('tabindex', '-1');
    contact.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', '#contact');
    contact.focus({ preventScroll: true });
  }

  // ---- Build the card ----
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  var card = el('aside', 'wh-book');
  card.setAttribute('role', 'complementary');
  card.setAttribute('aria-label', 'Book a free assessment');
  card.setAttribute('aria-hidden', 'true');
  card.hidden = true;

  var head = el('div', 'wh-book-head');
  var title = el('p', 'wh-book-title', 'Book a free assessment');
  title.id = 'wh-book-title';
  var close = el('button', 'wh-book-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close booking card');
  head.appendChild(title); head.appendChild(close);
  card.appendChild(head);
  var fallback = !meetingsUrl();
  card.appendChild(el('p', 'wh-book-text', fallback
    ? 'Here are our next five open business days. Choose a day to go to our contact form and ask for a free assessment then. Free, with no contract.'
    : 'Pick a day that works for you and we will follow up to set a time. Free, with no contract.'));

  var list = el('ul', 'wh-book-days');
  list.setAttribute('aria-label', 'Next five business days');
  var meetings = meetingsUrl();
  nextBusinessDays(new Date(), 5).forEach(function (d) {
    var li = el('li'), a = el('a', 'wh-book-day');
    a.href = hrefFor("Hi Merrick, I'd like to book a free assessment on " + shortLabel(d) + '.');
    a.appendChild(el('span', 'd-wd', WD[d.getDay()]));
    a.appendChild(el('span', 'd-md', MO[d.getMonth()] + ' ' + d.getDate()));
    a.setAttribute('aria-label', fallback
      ? 'Go to the contact form to ask for a free assessment on ' + longLabel(d)
      : 'Book a free assessment on ' + longLabel(d));
    if (meetings) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    if (fallback) a.addEventListener('click', goToContact);
    li.appendChild(a); list.appendChild(li);
  });
  card.appendChild(list);

  var cta = el('a', 'wh-book-cta', 'Request a free assessment');
  cta.href = hrefFor("Hi Merrick, I'd like to book a free assessment.");
  if (meetings) { cta.target = '_blank'; cta.rel = 'noopener noreferrer'; }
  if (fallback) cta.addEventListener('click', goToContact);
  card.appendChild(cta);
  if (fallback) card.appendChild(el('p', 'wh-book-note', 'The contact form does not fill in the day for you. Please mention the day you would like in your message.'));
  card.appendChild(el('p', 'wh-book-note', 'No contract, no cost.'));

  // ---- State ----
  var triggered = false, dismissed = false, shown = false, built = false;
  var blocked = {};   // reasons the card must step aside: contact, footer, cookie

  function isBlocked() { for (var k in blocked) if (blocked[k]) return true; return false; }
  function render() {
    var want = triggered && !dismissed && desktop.matches && !isBlocked();
    if (want === shown) return;
    shown = want;
    if (want) {
      if (!built) { document.body.appendChild(card); built = true; }
      card.hidden = false;
      card.removeAttribute('aria-hidden');
      card.removeAttribute('inert');
      // next frame so the slide-in transition runs
      requestAnimationFrame(function () { requestAnimationFrame(function () { if (shown) card.classList.add('is-visible'); }); });
    } else {
      if (card.contains(document.activeElement)) {
        var s = document.querySelector('.skip');
        if (s) s.focus({ preventScroll: true }); else document.activeElement.blur();
      }
      card.classList.remove('is-visible');
      card.setAttribute('aria-hidden', 'true');
      card.setAttribute('inert', '');
      if (dismissed || !desktop.matches) {
        setTimeout(function () { if (!shown) card.hidden = true; }, reduce ? 0 : 360);
      }
    }
  }
  function trigger() { if (triggered || dismissed) return; triggered = true; render(); }
  function dismiss() {
    if (dismissed) return;
    dismissed = true;
    rememberClosed();
    render();
  }

  close.addEventListener('click', dismiss);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && shown) dismiss();
  });

  // Timer
  setTimeout(trigger, DELAY_MS);

  // Scroll depth
  function onScroll() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (max > 0 && window.scrollY / max >= SCROLL_SHARE) { trigger(); window.removeEventListener('scroll', onScroll); }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Step aside while the contact section or footer is in view
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { blocked[en.target.tagName === 'FOOTER' ? 'footer' : 'contact'] = en.isIntersecting; });
      render();
    }, { threshold: 0 });
    var contact = document.getElementById('contact');
    if (contact && contact.tagName !== 'FOOTER') io.observe(contact);
    document.querySelectorAll('footer').forEach(function (f) { io.observe(f); });
  }

  // Stay out of the way while the cookie banner is open
  var banner = document.getElementById('cookie');
  if (banner) {
    var syncBanner = function () { blocked.cookie = !banner.hidden; render(); };
    new MutationObserver(syncBanner).observe(banner, { attributes: true, attributeFilter: ['hidden'] });
    syncBanner();
  }

  if (desktop.addEventListener) desktop.addEventListener('change', render); else if (desktop.addListener) desktop.addListener(render);
  // Another page in the same tab may have closed the card.
  window.addEventListener('pageshow', function () { if (closed()) { dismissed = true; render(); } });
})();
