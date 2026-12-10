/* NYC Balloon Shop – hero inquiry form synced with the Google Calendar booking backend.
 * Picking a date loads the free times; sending the form creates the calendar event.
 * Uses the same window.NYC_BOOKING.apiUrl as booking.js. Without it, the form falls back to email. */
(function () {
  'use strict';
  var form = document.getElementById('inquiry');
  var CFG = window.NYC_BOOKING || {};
  if (!form || !CFG.apiUrl) return;

  var TZ = 'America/New_York', NOTICE = 3, DAYS = 60;
  var dateEl = form.querySelector('[name="date"]');
  var timeEl = form.querySelector('[name="time"]');
  var zipEl = form.querySelector('[name="zip"]');
  var msg = form.querySelector('.inq-msg');
  var btn = form.querySelector('.btn-send');
  var slotsFor = {};

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function nyNow() {
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { date: p.year + '-' + p.month + '-' + p.day, min: (+p.hour % 24) * 60 + (+p.minute) };
  }
  function addDays(s, n) { var p = s.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2] + n)).toISOString().slice(0, 10); }
  function time12(t) { var h = +t.slice(0, 2); return ((h % 12) || 12) + ':' + t.slice(3) + ' ' + (h < 12 ? 'AM' : 'PM'); }
  function longDate(s) { var p = s.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2], 12)).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }); }
  function say(text, type) { msg.className = 'inq-msg' + (type ? ' is-' + type : ''); msg.innerHTML = text; msg.hidden = !text; }

  // date limits (New York time)
  var today = nyNow().date;
  form.removeAttribute('action'); form.removeAttribute('enctype');
  dateEl.min = today; dateEl.max = addDays(today, DAYS);   // applied when the field turns into a date picker on focus
  zipEl.addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 5); });

  function setTimeOptions(html, enabled) { timeEl.innerHTML = html; timeEl.disabled = !enabled; }

  function loadTimes(d, keepMsg) {
    if (!keepMsg) say('');
    if (!d || d < dateEl.min || d > dateEl.max) { setTimeOptions('<option value="" disabled selected>Select date first</option>', false); return Promise.resolve(); }
    setTimeOptions('<option value="" disabled selected>Loading times…</option>', false);
    return fetch(CFG.apiUrl + '?action=availability&from=' + d + '&to=' + d + '&_=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data || !data.ok) throw new Error('bad');
        var n = nyNow();
        var list = (data.days && data.days[d]) || [];
        if (d === n.date) list = list.filter(function (s) { return +s.t.slice(0, 2) * 60 + +s.t.slice(3) >= n.min + NOTICE * 60; });
        slotsFor[d] = list;
        var free = list.filter(function (s) { return s.ok; }).length;
        if (!free) { setTimeOptions('<option value="" disabled selected>Fully booked – pick another date</option>', false); return; }
        var html = '<option value="" disabled selected>Select Time * (' + free + ' open)</option>';
        list.forEach(function (s) {
          html += '<option value="' + s.t + '"' + (s.ok ? '' : ' disabled') + '>' + time12(s.t) + (s.ok ? '' : ' – Booked') + '</option>';
        });
        setTimeOptions(html, true);
      })
      .catch(function () {
        setTimeOptions('<option value="" disabled selected>Couldn\'t load times</option>', false);
        say('Couldn\'t load available times. Please try again or call <a href="tel:+12123003597">+1 (212) 300-3597</a>.', 'error');
      });
  }

  dateEl.addEventListener('change', function () { loadTimes(dateEl.value); });

  // attachment (image / PDF / Word / Excel, max 10 MB) – emailed to the shop with the booking
  var MAX_FILE = 10 * 1024 * 1024;
  var fileEl = form.querySelector('[name="attachment"]');
  var fileBox = fileEl && fileEl.closest('.inq-file');
  var fileText = fileBox && fileBox.querySelector('.inq-file-text b');
  var fileBtn = fileBox && fileBox.querySelector('.inq-file-btn');
  function resetFile() {
    if (!fileEl) return;
    fileEl.value = ''; fileBox.classList.remove('has-file');
    fileText.textContent = 'Attach design you like'; fileBtn.textContent = 'Choose file';
  }
  if (fileEl) fileEl.addEventListener('change', function () {
    var f = fileEl.files && fileEl.files[0];
    if (!f) return resetFile();
    if (f.size > MAX_FILE) { resetFile(); say('That file is larger than 10 MB. Please choose a smaller file.', 'error'); return; }
    say(''); fileBox.classList.add('has-file');
    fileText.textContent = f.name; fileBtn.textContent = 'Change';
  });
  function readFile() {
    var f = fileEl && fileEl.files && fileEl.files[0];
    if (!f) return Promise.resolve(null);
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res({ name: f.name, type: f.type || 'application/octet-stream', data: String(r.result).split(',')[1] || '' }); };
      r.onerror = rej;
      r.readAsDataURL(f);
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    if (!/^\d{5}$/.test(zipEl.value)) { say('Please enter a 5-digit ZIP code.', 'error'); zipEl.focus(); return; }
    var fd = new FormData(form);
    var data = {
      action: 'book', source: 'inquiry',
      date: fd.get('date'), time: fd.get('time'),
      name: fd.get('name'), email: fd.get('email'), phone: fd.get('phone'),
      zip: fd.get('zip'), service: fd.get('occasion'), placement: fd.getAll('placement').join(' & '),
      address: '', notes: fd.get('message') || ''
    };
    btn.disabled = true; btn.classList.add('is-busy'); say('');
    readFile()
      .then(function (file) {
        if (file) { data.file = file; say('Uploading your file…'); }
        return fetch(CFG.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) });
      })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (r && r.ok) { say(''); return done(data); }
        if (r && r.error === 'taken') {
          return loadTimes(data.date, true).then(function () { say('Sorry, ' + time12(data.time) + ' was just booked. Please choose another time.', 'error'); });
        }
        if (r && (r.error === 'bad_file' || r.error === 'file_too_big')) return say('Please attach an image, PDF, Word or Excel file up to 10 MB.', 'error');
        if (r && r.error === 'too_soon') return say('That time is too close to book online. Please pick a later time or call us.', 'error');
        say('Something went wrong. Please try again or call <a href="tel:+12123003597">+1 (212) 300-3597</a>.', 'error');
      })
      .catch(function () { say('Connection problem. Please try again or call <a href="tel:+12123003597">+1 (212) 300-3597</a>.', 'error'); })
      .then(function () { btn.disabled = false; btn.classList.remove('is-busy'); });
  });

  function esc(s) { return String(s || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function done(d) {
    var grid = form.querySelector('.inquiry-grid');
    var box = document.createElement('div');
    box.className = 'inq-done';
    box.innerHTML = '<div class="inq-done-icon"><i class="fa-solid fa-check"></i></div>' +
      '<h3>Inquiry Received – Time Reserved!</h3>' +
      '<p><b>' + longDate(d.date) + '</b> at <b>' + time12(d.time) + ' (ET)</b><br>' + esc(d.service) + (d.placement ? ' · ' + esc(d.placement) : '') + ' · ZIP ' + esc(d.zip) +
      (d.file ? '<br><i class="fa-solid fa-paperclip"></i> ' + esc(d.file.name) : '') + '</p>' +
      '<p class="inq-done-sub">A calendar invite was sent to ' + esc(d.email) + '. Our team will contact you shortly to confirm the details.</p>' +
      '<button type="button" class="btn btn-teal inq-again">Send another inquiry</button>';
    grid.hidden = true; btn.hidden = true; form.querySelector('.inq-note').hidden = true;
    grid.parentNode.insertBefore(box, grid);
    box.querySelector('.inq-again').addEventListener('click', function () {
      box.remove(); form.reset(); resetFile(); grid.hidden = false; btn.hidden = false; form.querySelector('.inq-note').hidden = false;
      dateEl.type = 'text'; setTimeOptions('<option value="" disabled selected>Select date first</option>', false);
    });
    // refresh the big booking calendar too, if it's on the page
    if (window.NYC_BOOKING_REFRESH) window.NYC_BOOKING_REFRESH();
  }
})();
