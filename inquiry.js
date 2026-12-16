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

  function setTimeOptions(html, enabled) { if (!timeEl) return; timeEl.innerHTML = html; timeEl.disabled = !enabled; }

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

  // attachment (image, video, PDF, Word, Excel …) – uploaded to the shop's Google Drive, linked in the booking
  var MAX_FILE = 5 * 1024 * 1024 * 1024;  // 5 GB safety cap
  var fileEl = form.querySelector('[name="attachment"]');
  var fileBox = fileEl && fileEl.closest('.inq-file');
  var fileText = fileBox && fileBox.querySelector('.inq-file-text b');
  var fileBtn = fileBox && fileBox.querySelector('.inq-file-btn');
  var bar = fileBox && fileBox.querySelector('.inq-progress');
  function resetFile() {
    if (!fileEl) return;
    fileEl.value = ''; fileBox.classList.remove('has-file');
    fileText.textContent = 'Attach design you like'; fileBtn.textContent = 'Choose file';
    progress(null);
  }
  function progress(p) {
    if (!bar) return;
    if (p == null) { bar.hidden = true; bar.firstChild.style.width = '0'; fileEl.disabled = false; return; }
    bar.hidden = false; fileEl.disabled = true;
    bar.firstChild.style.width = Math.round(p * 100) + '%';
    fileBtn.textContent = p >= 1 ? 'Uploaded' : 'Uploading ' + Math.round(p * 100) + '%';
  }
  if (fileEl) fileEl.addEventListener('change', function () {
    var f = fileEl.files && fileEl.files[0];
    if (!f) return resetFile();
    if (f.size > MAX_FILE) { resetFile(); say('That file is too large. Please send it by email instead.', 'error'); return; }
    say(''); fileBox.classList.add('has-file');
    fileText.textContent = f.name; fileBtn.textContent = 'Change';
  });

  function api(body) {
    return fetch(CFG.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }
  // Straight to Google Drive (fast). Resolves true when every byte was sent.
  function directUpload(url, f) {
    return new Promise(function (res) {
      var sent = false, xhr = new XMLHttpRequest();
      xhr.open('PUT', url);
      xhr.upload.onprogress = function (e) { if (e.lengthComputable) progress(e.loaded / e.total); };
      xhr.upload.onload = function () { sent = true; };
      xhr.onload = function () { res(xhr.status === 200 || xhr.status === 201 || sent); };
      xhr.onerror = function () { res(sent); };
      xhr.send(f);
    });
  }
  // Fallback: 8 MB pieces through the booking script.
  function chunkedUpload(url, f, size) {
    var offset = 0;
    function next() {
      if (offset >= f.size) return Promise.resolve(true);
      var piece = f.slice(offset, offset + size);
      return new Promise(function (res, rej) {
        var r = new FileReader();
        r.onload = function () { res(String(r.result).split(',')[1] || ''); };
        r.onerror = rej; r.readAsDataURL(piece);
      }).then(function (b64) {
        return api({ action: 'upload_chunk', uploadUrl: url, offset: offset, total: f.size, data: b64 });
      }).then(function (r) {
        if (!r || !r.ok) throw new Error('chunk');
        offset += piece.size; progress(offset / f.size);
        return r.done ? true : next();
      });
    }
    return next();
  }
  function uploadFile(meta) {
    var f = fileEl && fileEl.files && fileEl.files[0];
    if (!f) return Promise.resolve(null);
    progress(0); say('Uploading your file… please keep this page open.');
    return api({ action: 'upload_start', name: f.name, type: f.type, size: f.size, date: meta.date, customer: meta.name, origin: location.origin })
      .then(function (r) {
        if (!r || !r.ok) { var e = new Error('start'); e.code = r && r.error; throw e; }
        return directUpload(r.uploadUrl, f).then(function (ok) {
          if (ok) return true;
          progress(0);
          return chunkedUpload(r.uploadUrl, f, r.chunk || 8 * 1024 * 1024);
        }).then(function () { progress(1); return { url: r.uploadUrl, size: f.size, name: f.name }; });
      });
  }


  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    if (!/^\d{5}$/.test(zipEl.value)) { say('Please enter a 5-digit ZIP code.', 'error'); zipEl.focus(); return; }
    var fd = new FormData(form);
    var data = {
      action: 'book', source: 'inquiry',
      date: fd.get('date'), time: fd.get('time') || '',
      name: fd.get('name'), email: fd.get('email'), phone: fd.get('phone'),
      zip: fd.get('zip'), service: fd.get('occasion'), placement: fd.getAll('placement').join(' & '),
      address: '', notes: fd.get('message') || ''
    };
    btn.disabled = true; btn.classList.add('is-busy'); say('');
    uploadFile(data)
      .then(function (up) {
        if (up) { data.upload = { url: up.url, size: up.size }; data.fileName = up.name; say('Saving your booking…'); }
        return api(data);
      })
      .then(function (r) {
        if (r && r.ok) { say(''); return done(data); }
        if (r && r.error === 'taken') {
          return loadTimes(data.date, true).then(function () { say('Sorry, ' + time12(data.time) + ' was just booked. Please choose another time.', 'error'); });
        }
        if (r && r.error === 'upload_failed') { progress(null); return say('The file upload didn\'t finish. Please try again.', 'error'); }
        if (r && r.error === 'too_soon') return say('That time is too close to book online. Please pick a later time or call us.', 'error');
        say('Something went wrong. Please try again or call <a href="tel:+12123003597">+1 (212) 300-3597</a>.', 'error');
      })
      .catch(function (err) {
        progress(null); if (fileEl && fileEl.files && fileEl.files[0]) fileBtn.textContent = 'Change';
        if (err && (err.code === 'bad_file' || err.code === 'file_too_big')) return say('This file type can\'t be uploaded. Please attach an image, video, PDF, Word or Excel file.', 'error');
        say((err && (err.message === 'start' || err.message === 'chunk') ? 'The file upload didn\'t finish. ' : 'Connection problem. ') + 'Please try again or call <a href="tel:+12123003597">+1 (212) 300-3597</a>.', 'error');
      })
      .then(function () { btn.disabled = false; btn.classList.remove('is-busy'); });
  });

  function esc(s) { return String(s || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function done(d) {
    var grid = form.querySelector('.inquiry-grid');
    var box = document.createElement('div');
    box.className = 'inq-done';
    box.innerHTML = '<div class="inq-done-icon"><i class="fa-solid fa-check"></i></div>' +
      '<h3>Inquiry Received!</h3>' +
       '<p><b>' + longDate(d.date) + '</b>' + (d.time ? ' at <b>' + time12(d.time) + ' (ET)</b>' : '') + '<br>' + esc(d.service) + (d.placement ? ' · ' + esc(d.placement) : '') + ' · ZIP ' + esc(d.zip) +
      (d.fileName ? '<br><i class="fa-solid fa-paperclip"></i> ' + esc(d.fileName) : '') + '</p>' +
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
