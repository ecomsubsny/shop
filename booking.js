/* NYC Balloon Shop – booking calendar
 * Live mode: set window.NYC_BOOKING.apiUrl to the Google Apps Script web-app URL (see BOOKING-SETUP.md).
 * Preview mode (no apiUrl): availability is simulated and bookings are kept only in this browser.
 */
(function () {
  'use strict';
  var root = document.getElementById('booking-app');
  if (!root) return;

  var CFG = Object.assign({
    apiUrl: '', tz: 'America/New_York', open: 0, close: 24, slot: 60, notice: 3, daysAhead: 60
  }, window.NYC_BOOKING || {});
  var LIVE = !!CFG.apiUrl;
  var DEMO_KEY = 'nycbs-demo-bookings';

  var $ = function (sel) { return root.querySelector(sel); };
  var els = {
    demo: $('.bk-demo'), steps: root.querySelectorAll('.bk-steps li'),
    month: $('.bk-month'), days: $('.bk-days'), prev: $('[data-nav="-1"]'), next: $('[data-nav="1"]'),
    dateLabel: $('.bk-date-label'), slots: $('.bk-slots'), body: $('.bk-body'),
    form: $('.bk-form'), summary: $('.bk-summary'), msg: $('.bk-msg'), submit: $('.bk-submit'),
    done: $('.bk-done'), doneText: $('.bk-done-text'), doneSummary: $('.bk-done-summary')
  };

  /* ---------- date helpers (all in New York wall-clock time) ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function nyNow() {
    var parts = {};
    new Intl.DateTimeFormat('en-US', {
      timeZone: CFG.tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
    return { date: parts.year + '-' + parts.month + '-' + parts.day, min: (+parts.hour % 24) * 60 + (+parts.minute) };
  }
  function addDays(s, n) {
    var p = s.split('-').map(Number);
    return new Date(Date.UTC(p[0], p[1] - 1, p[2] + n)).toISOString().slice(0, 10);
  }
  function ymd(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }
  function weekday(s) { var p = s.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay(); }
  function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function longDate(s) {
    var p = s.split('-').map(Number);
    return new Date(Date.UTC(p[0], p[1] - 1, p[2], 12)).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }
  function time12(t) {
    var h = +t.slice(0, 2), m = t.slice(3);
    return ((h % 12) || 12) + ':' + m + ' ' + (h < 12 ? 'AM' : 'PM');
  }
  function slotTimes() {
    var out = [];
    for (var m = CFG.open * 60; m + CFG.slot <= CFG.close * 60; m += CFG.slot) out.push(pad(Math.floor(m / 60)) + ':' + pad(m % 60));
    return out;
  }

  /* ---------- state ---------- */
  var now = nyNow();
  var today = now.date;
  var lastDay = addDays(today, CFG.daysAhead);
  var view = { y: +today.slice(0, 4), m: +today.slice(5, 7) };
  var avail = {};            // date -> [{t, ok}]
  var loadedMonths = {};     // "YYYY-MM" -> true | promise
  var sel = { date: null, time: null };

  /* ---------- preview (demo) availability ---------- */
  function demoBookings() { try { return JSON.parse(localStorage.getItem(DEMO_KEY) || '{}'); } catch (e) { return {}; } }
  function saveDemoBooking(d, t) {
    try { var b = demoBookings(); (b[d] = b[d] || []).push(t); localStorage.setItem(DEMO_KEY, JSON.stringify(b)); } catch (e) {}
  }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function demoDay(d) {
    var mine = demoBookings()[d] || [];
    var n = nyNow();
    var fullDay = hash(d + 'full') % 11 === 0;          // an occasional fully booked day
    return slotTimes().map(function (t) {
      var mins = +t.slice(0, 2) * 60 + +t.slice(3);
      var past = d < n.date || (d === n.date && mins < n.min + CFG.notice * 60);
      var taken = fullDay || hash(d + t) % 100 < 28 || mine.indexOf(t) !== -1;
      return { t: t, ok: !past && !taken };
    });
  }

  /* ---------- loading availability ---------- */
  function monthRange(y, m) {
    var from = ymd(y, m, 1), to = ymd(y, m, daysInMonth(y, m));
    if (from < today) from = today;
    if (to > lastDay) to = lastDay;
    return { from: from, to: to };
  }
  function loadMonth(y, m, force) {
    var key = y + '-' + pad(m);
    if (loadedMonths[key] && !force) return Promise.resolve(loadedMonths[key]);
    var r = monthRange(y, m);
    if (r.to < r.from) { loadedMonths[key] = true; return Promise.resolve(true); }
    if (!LIVE) {
      for (var d = r.from; d <= r.to; d = addDays(d, 1)) avail[d] = demoDay(d);
      loadedMonths[key] = true;
      return Promise.resolve(true);
    }
    var url = CFG.apiUrl + (CFG.apiUrl.indexOf('?') === -1 ? '?' : '&') + 'action=availability&from=' + r.from + '&to=' + r.to + '&_=' + Date.now();
    var p = fetch(url, { cache: 'no-store' }).then(function (res) { return res.json(); }).then(function (data) {
      if (!data || !data.ok) throw new Error('bad response');
      if (data.config) {
        ['open', 'close', 'slot', 'notice', 'daysAhead'].forEach(function (k) { if (data.config[k] != null) CFG[k] = data.config[k]; });
      }
      Object.keys(data.days || {}).forEach(function (d) { avail[d] = data.days[d]; });
      loadedMonths[key] = true;
      return true;
    }).catch(function () { delete loadedMonths[key]; throw new Error('load'); });
    loadedMonths[key] = p;
    return p;
  }

  /* ---------- rendering ---------- */
  function setStep(n) {
    els.steps.forEach(function (li) {
      var s = +li.getAttribute('data-step');
      li.classList.toggle('is-active', s === n);
      li.classList.toggle('is-done', s < n);
    });
  }

  function renderCalendar(loading) {
    var y = view.y, m = view.m;
    els.month.textContent = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', year: 'numeric' });
    els.prev.disabled = ymd(y, m, 1) <= ymd(+today.slice(0, 4), +today.slice(5, 7), 1);
    els.next.disabled = ymd(y, m, daysInMonth(y, m)) >= lastDay;

    var html = '';
    var first = ymd(y, m, 1);
    for (var i = 0; i < weekday(first); i++) html += '<span class="bk-day is-empty" aria-hidden="true"></span>';
    for (var day = 1; day <= daysInMonth(y, m); day++) {
      var d = ymd(y, m, day);
      var cls = 'bk-day', label = '', disabled = true;
      if (d < today || d > lastDay) { cls += ' is-off'; }
      else if (loading && !avail[d]) { cls += ' is-loading'; }
      else if (avail[d]) {
        var free = avail[d].filter(function (s) { return s.ok; }).length;
        if (free === 0) { cls += ' is-full'; label = '<small>Booked</small>'; }
        else { cls += ' is-open'; disabled = false; label = '<small>' + free + ' open</small>'; }
      } else { cls += ' is-off'; }
      if (d === today) cls += ' is-today';
      if (d === sel.date) cls += ' is-selected';
      html += '<button type="button" class="' + cls + '" data-date="' + d + '"' + (disabled ? ' disabled' : '') +
        ' aria-label="' + longDate(d) + (disabled ? ' (unavailable)' : '') + '"><b>' + day + '</b>' + label + '</button>';
    }
    els.days.innerHTML = html;
  }

  function renderSlots() {
    if (!sel.date) {
      els.dateLabel.textContent = 'Choose a date to see open times';
      els.slots.innerHTML = '<div class="bk-slots-empty"><i class="fa-regular fa-calendar-check"></i><span>Select a date on the calendar</span></div>';
      return;
    }
    els.dateLabel.textContent = longDate(sel.date);
    var list = avail[sel.date] || [];
    var n = nyNow();
    if (sel.date === n.date) {          // hide times that have already passed today (or are inside the notice window)
      list = list.filter(function (s) { return +s.t.slice(0, 2) * 60 + +s.t.slice(3) >= n.min + CFG.notice * 60; });
    }
    var groups = [['Late Night', 'fa-star', 0, 6], ['Morning', 'fa-sun', 6, 12], ['Afternoon', 'fa-cloud-sun', 12, 17], ['Evening', 'fa-moon', 17, 24]];
    var html = '';
    groups.forEach(function (g) {
      var items = list.filter(function (s) { var h = +s.t.slice(0, 2); return h >= g[2] && h < g[3]; });
      if (!items.length) return;
      html += '<div class="bk-slot-group"><h4><i class="fa-solid ' + g[1] + '"></i> ' + g[0] + '</h4><div class="bk-slot-grid">';
      items.forEach(function (s) {
        var on = s.t === sel.time;
        html += '<button type="button" class="bk-slot' + (s.ok ? '' : ' is-taken') + (on ? ' is-selected' : '') + '" data-time="' + s.t + '"' +
          (s.ok ? '' : ' disabled aria-label="' + time12(s.t) + ' already booked"') + '>' + time12(s.t) +
          (s.ok ? '' : '<small>Booked</small>') + '</button>';
      });
      html += '</div></div>';
    });
    els.slots.innerHTML = html || '<div class="bk-slots-empty"><span>No times on this day</span></div>';
  }

  function showView(name) {
    els.body.hidden = name !== 'pick';
    els.form.hidden = name !== 'form';
    els.done.hidden = name !== 'done';
  }

  function refresh(force) {
    renderCalendar(true);
    return loadMonth(view.y, view.m, force).then(function () {
      renderCalendar(false);
      renderSlots();
    }).catch(function () {
      renderCalendar(false);
      els.slots.innerHTML = '<div class="bk-slots-empty is-error"><i class="fa-solid fa-triangle-exclamation"></i><span>Couldn\'t load availability. Please refresh or call <a href="tel:+12123003597">+1 (212) 300-3597</a>.</span></div>';
    });
  }

  /* ---------- events ---------- */
  els.prev.addEventListener('click', function () { view.m--; if (view.m < 1) { view.m = 12; view.y--; } refresh(); });
  els.next.addEventListener('click', function () { view.m++; if (view.m > 12) { view.m = 1; view.y++; } refresh(); });

  els.days.addEventListener('click', function (e) {
    var b = e.target.closest('.bk-day.is-open');
    if (!b) return;
    sel.date = b.getAttribute('data-date'); sel.time = null;
    setStep(2); renderCalendar(false); renderSlots();
    if (window.matchMedia('(max-width: 900px)').matches) $('.bk-times').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  els.slots.addEventListener('click', function (e) {
    var b = e.target.closest('.bk-slot:not(.is-taken)');
    if (!b) return;
    sel.time = b.getAttribute('data-time');
    renderSlots();
    els.summary.innerHTML = '<span><i class="fa-solid fa-calendar-day"></i> ' + longDate(sel.date) + '</span>' +
      '<span><i class="fa-solid fa-clock"></i> ' + time12(sel.time) + ' ET</span>';
    els.msg.hidden = true;
    setStep(3); showView('form');
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    var first = els.form.querySelector('input[name="name"]'); if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 350);
  });

  root.querySelector('.bk-back').addEventListener('click', function () {
    sel.time = null; setStep(2); showView('pick'); renderSlots();
  });

  function showMsg(text, type) {
    els.msg.className = 'bk-msg' + (type ? ' is-' + type : '');
    els.msg.innerHTML = text; els.msg.hidden = false;
  }

  els.form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!els.form.checkValidity()) { els.form.reportValidity(); return; }
    var fd = new FormData(els.form), data = { action: 'book', date: sel.date, time: sel.time };
    fd.forEach(function (v, k) { data[k] = v; });

    // final local check (preview mode, or stale page)
    var slot = (avail[sel.date] || []).filter(function (s) { return s.t === sel.time; })[0];
    if (!slot || !slot.ok) { return slotTaken(); }

    els.submit.disabled = true; els.submit.classList.add('is-busy');
    var req = LIVE
      ? fetch(CFG.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) }).then(function (r) { return r.json(); })
      : new Promise(function (res) {
          setTimeout(function () {
            var mine = demoBookings()[sel.date] || [];
            if (mine.indexOf(sel.time) !== -1) return res({ ok: false, error: 'taken' });
            saveDemoBooking(sel.date, sel.time); res({ ok: true });
          }, 700);
        });

    req.then(function (r) {
      if (r && r.ok) return success(data);
      if (r && r.error === 'taken') return slotTaken();
      if (r && r.error === 'too_soon') return showMsg('That time is too close to book online. Please pick a later time or call us.', 'error');
      if (r && r.error === 'missing_fields') return showMsg('Please complete all required fields (5-digit ZIP code).', 'error');
      showMsg('Something went wrong. Please try again or call <a href="tel:+12123003597">+1 (212) 300-3597</a>.', 'error');
    }).catch(function () {
      showMsg('Connection problem. Please try again or call <a href="tel:+12123003597">+1 (212) 300-3597</a>.', 'error');
    }).then(function () { els.submit.disabled = false; els.submit.classList.remove('is-busy'); });
  });

  function slotTaken() {
    var keepDate = sel.date;
    sel.time = null;
    setStep(2); showView('pick');
    loadedMonths = {};
    refresh(true).then(function () {
      sel.date = keepDate; renderCalendar(false); renderSlots();
      els.slots.insertAdjacentHTML('afterbegin', '<div class="bk-slots-alert"><i class="fa-solid fa-circle-exclamation"></i> Sorry, that time was just booked. Please choose another time.</div>');
    });
  }

  function success(data) {
    // mark slot as taken locally so it can't be picked again on this page
    (avail[data.date] || []).forEach(function (s) { if (s.t === data.time) s.ok = false; });
    setStep(4); showView('done');
    els.doneText.innerHTML = LIVE
      ? 'Your time is reserved. A calendar invite has been sent to <b>' + escapeHtml(data.email) + '</b> and our team will contact you to confirm the details.'
      : '<b>Preview mode:</b> this booking was saved only in your browser so you can test the calendar. Once Google Calendar is connected, bookings go straight to the shop\'s calendar.';
    els.doneSummary.innerHTML =
      '<li><i class="fa-solid fa-calendar-day"></i><span>Date</span><b>' + longDate(data.date) + '</b></li>' +
      '<li><i class="fa-solid fa-clock"></i><span>Time</span><b>' + time12(data.time) + ' (ET)</b></li>' +
      '<li><i class="fa-solid fa-gift"></i><span>Service</span><b>' + escapeHtml(data.service) + '</b></li>' +
      '<li><i class="fa-solid fa-location-dot"></i><span>Location</span><b>' + escapeHtml(data.address) + ', ' + escapeHtml(data.zip) + '</b></li>';
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  root.querySelector('.bk-again').addEventListener('click', function () {
    els.form.reset(); sel = { date: null, time: null };
    setStep(1); showView('pick'); renderCalendar(false); renderSlots();
  });

  function escapeHtml(s) { return String(s || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- start ---------- */
  if (!LIVE) els.demo.hidden = false;
  var minDate = els.form.querySelector('[name="zip"]');
  if (minDate) minDate.addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 5); });
  setStep(1); showView('pick'); renderSlots(); refresh();
  window.NYC_BOOKING_REFRESH = function () { loadedMonths = {}; refresh(true); };
})();
