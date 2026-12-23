/* WayHome Marketing: "Book a free assessment" card.
   Settings you can change are at the top. */
(function () {
  'use strict';

  // ---- settings -----------------------------------------------------------
  var NAME = 'Logan Palmer';
  var TITLE = 'Business Consultant';
  // Paste a booking link here. Either works:
  //  - Microsoft Bookings ("Bookings with me") link from Outlook: opens in a new tab and books straight into Outlook
  //  - HubSpot Meetings link (for example https://meetings-na2.hubspot.com/logan-palmer): opens in a pop-up on the site
  // When it's set, the button opens your real calendar.
  // While it's empty, the button takes visitors to the contact form with their chosen day filled in.
  var MEETINGS_URL = '';
  var SHOW_AFTER_SECONDS = 15;   // or when the visitor scrolls 35% of the page, whichever comes first
  // US holidays (no calls offered)
  var HOLIDAYS = ['2026-12-25', '2027-01-01', '2027-01-18', '2027-02-15', '2027-05-31', '2027-06-18',
                  '2027-07-05', '2027-09-06', '2027-11-11', '2027-11-25', '2027-12-24', '2027-12-31'];
  // ------------------------------------------------------------------------

  var KEY = 'wh-book-closed';
  function closedBefore() { try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function rememberClosed() { try { sessionStorage.setItem(KEY, '1'); } catch (e) {} }
  if (closedBefore()) return;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var LONG = { weekday: 'long', month: 'long', day: 'numeric' };

  // next five business days, starting tomorrow
  var days = [], d = new Date(); d.setHours(12, 0, 0, 0);
  while (days.length < 5) {
    d.setDate(d.getDate() + 1);
    var wd = d.getDay();
    if (wd !== 0 && wd !== 6 && HOLIDAYS.indexOf(iso(d)) === -1) days.push(new Date(d));
  }

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }

  var card = el('aside', 'book'); card.id = 'book'; card.hidden = true;
  card.setAttribute('aria-label', 'Book a free assessment');
  var close = el('button', 'book-close'); close.type = 'button'; close.setAttribute('aria-label', 'Close');
  close.innerHTML = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  var who = el('div', 'book-who');
  var txt = el('div'); txt.appendChild(el('b', '', NAME)); txt.appendChild(el('span', '', TITLE));
  who.appendChild(txt);

  var h = el('h2', '', 'Your free sales and marketing assessment');
  var p = el('p', '', 'Pick a day for a 20-minute call. We\u2019ll show you where families drop off between their first search and a tour, and how to fix it.');

  var row = el('div', 'book-days'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Choose a day');
  var chosen = days[0];
  days.forEach(function (day, i) {
    var b = el('button', 'book-day'); b.type = 'button';
    b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
    b.setAttribute('aria-label', day.toLocaleDateString('en-US', LONG));
    b.appendChild(el('span', '', DOW[day.getDay()])); b.appendChild(el('b', '', String(day.getDate())));
    b.addEventListener('click', function () {
      chosen = day;
      [].forEach.call(row.children, function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
    });
    row.appendChild(b);
  });

  var go = el('button', 'book-go', 'Book my free assessment'); go.type = 'button';
  var note = el('p', 'book-note', 'No cost and no obligation.');
  [close, who, h, p, row, go, note].forEach(function (n) { card.appendChild(n); });
  document.body.appendChild(card);

  // pop-up for the real calendar (only used when MEETINGS_URL is set)
  var modal = null;
  function openCalendar() {
    if (!modal) {
      modal = el('div', 'book-modal'); modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'Choose a time for your free assessment');
      var panel = el('div', 'book-panel'), x = close.cloneNode(true), frame = el('iframe');
      frame.title = 'Booking calendar';
      frame.src = MEETINGS_URL + (MEETINGS_URL.indexOf('?') > -1 ? '&' : '?') + 'embed=true';
      x.addEventListener('click', shut); panel.appendChild(x); panel.appendChild(frame); modal.appendChild(panel);
      modal.addEventListener('click', function (e) { if (e.target === modal) shut(); });
      document.body.appendChild(modal);
    }
    modal.hidden = false; modal.querySelector('.book-close').focus();
  }
  function shut() { if (modal) { modal.hidden = true; go.focus(); } }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (modal && !modal.hidden) shut(); else if (!card.hidden) dismiss();
  });

  go.addEventListener('click', function () {
    if (MEETINGS_URL) {
      // HubSpot allows its calendar inside a pop-up; other booking pages (like Microsoft Bookings) open in a new tab
      if (/hubspot\.com/.test(MEETINGS_URL)) openCalendar();
      else window.open(MEETINGS_URL, '_blank', 'noopener');
      return;
    }
    var msg = 'I\u2019d like to book my free sales and marketing assessment call. Preferred day: ' +
              chosen.toLocaleDateString('en-US', LONG) + '.';
    location.href = 'index.html?message=' + encodeURIComponent(msg) + '#contact';
  });

  function dismiss() { card.classList.remove('show'); rememberClosed(); setTimeout(function () { card.hidden = true; }, 350); }
  close.addEventListener('click', dismiss);

  // show once: after a short delay or after some scrolling
  var shown = false;
  function show() {
    if (shown || closedBefore()) return; shown = true;
    card.hidden = false; requestAnimationFrame(function () { card.classList.add('show'); });
    window.removeEventListener('scroll', onScroll);
  }
  function onScroll() {
    var max = document.documentElement.scrollHeight - innerHeight;
    if (max > 0 && scrollY / max > 0.35) show();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  setTimeout(show, SHOW_AFTER_SECONDS * 1000);

  // step aside while the contact form or footer is on screen, so it never covers them
  if ('IntersectionObserver' in window) {
    var inView = new Set();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) inView.add(en.target); else inView.delete(en.target); });
      card.style.visibility = inView.size ? 'hidden' : '';
    });
    ['#contact', 'footer'].forEach(function (sel) { var t = document.querySelector(sel); if (t) io.observe(t); });
  }
})();
