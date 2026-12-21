/* NYC Balloon Shop – inquiry form (Party Balloons formula, NYC shop account only).
 * Submit -> Apps Script backend (window.NYC_BOOKING.apiUrl, deployed from
 * nycballoonshop@gmail.com) -> row in that account's Drive Sheet
 * "NYC Balloon Shop Customer Inquiries" (tab Inquiries, newest first,
 * source page included) + email to nycballoonshop@gmail.com.
 * Attachments upload to that account's Drive folder and are linked in
 * the Sheet row and the email. No time/calendar booking is required. */
(function () {
  'use strict';
  var form = document.getElementById('inquiry');
  var CFG = window.NYC_BOOKING || {};
  if (!form || !CFG.apiUrl) return;
  var dateEl = form.querySelector('[name="date"]');
  var zipEl = form.querySelector('[name="zip"]');
  var msg = form.querySelector('.inq-msg');
  var btn = form.querySelector('.btn-send');
  var hp = document.createElement('input');
  hp.type = 'text'; hp.name = 'website'; hp.tabIndex = -1; hp.autocomplete = 'off';
  hp.setAttribute('aria-hidden', 'true');
  hp.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0';
  form.appendChild(hp);
  function say(text, type) {
    if (!msg) return;
    msg.className = 'inq-msg' + (type ? ' is-' + type : '');
    msg.innerHTML = text; msg.hidden = !text;
    if (type === 'success') msg.style.cssText = 'background:#e6f4ea;color:#137333;border:1px solid #34a853;border-radius:8px;padding:12px 14px;font-weight:600';
    else if (type === 'error') msg.style.cssText = 'background:#fce8e6;color:#a50e0e;border:1px solid #d93025;border-radius:8px;padding:12px 14px;font-weight:600';
    else msg.style.cssText = '';
  }
  function esc(s) { return String(s || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  form.removeAttribute('action'); form.removeAttribute('enctype');
  if (zipEl) zipEl.addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 5); });
  var MAX_FILE = 5 * 1024 * 1024 * 1024;
  var fileEl = form.querySelector('[name="attachment"]');
  var fileBox = fileEl && fileEl.closest('.inq-file');
  var fileText = fileBox && fileBox.querySelector('.inq-file-text b');
  var fileBtn = fileBox && fileBox.querySelector('.inq-file-btn');
  var bar = fileBox && fileBox.querySelector('.inq-progress');
  function resetFile() {
    if (!fileEl) return;
    fileEl.value = ''; fileBox.classList.remove('has-file');
    if (fileText) fileText.textContent = 'Attach design you like';
    if (fileBtn) fileBtn.textContent = 'Choose file';
    progress(null);
  }
  function progress(p) {
    if (!bar) return;
    if (p == null) { bar.hidden = true; bar.firstChild.style.width = '0'; fileEl.disabled = false; return; }
    bar.hidden = false; fileEl.disabled = true;
    bar.firstChild.style.width = Math.round(p * 100) + '%';
    if (fileBtn) fileBtn.textContent = p >= 1 ? 'Uploaded' : 'Uploading ' + Math.round(p * 100) + '%';
  }
  if (fileEl) fileEl.addEventListener('change', function () {
    var f = fileEl.files && fileEl.files[0];
    if (!f) return resetFile();
    if (f.size > MAX_FILE) { resetFile(); say('That file is too large. Please send it by email instead.', 'error'); return; }
    say(''); fileBox.classList.add('has-file');
    if (fileText) fileText.textContent = f.name;
    if (fileBtn) fileBtn.textContent = 'Change';
  });
  function api(body) {
    return fetch(CFG.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }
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
    return api({ action: 'upload_start', name: f.name, type: f.type, size: f.size, date: meta.event_date, customer: meta.name, origin: location.origin })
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
    if (zipEl && !/^\d{5}$/.test(zipEl.value)) { say('Please enter a 5-digit ZIP code.', 'error'); zipEl.focus(); return; }
    var fd = new FormData(form);
    var data = {
      action: 'inquiry',
      source_page: location.href,
      source: 'nycballoonshop.com' + location.pathname,
      website: hp.value || '',
      name: fd.get('name') || '',
      email: fd.get('email') || '',
      phone: fd.get('phone') || '',
      event_date: fd.get('date') || '',
      delivery_zip: fd.get('zip') || '',
      occasion: fd.get('occasion') || '',
      balloons: fd.getAll('placement').join(' & '),
      message: fd.get('message') || ''
    };
    btn.disabled = true; btn.classList.add('is-busy'); say('');
    uploadFile(data)
      .then(function (up) {
        if (up) { data.upload = { url: up.url, size: up.size }; data.fileName = up.name; say('Sending your inquiry…'); }
        return api(data);
      })
      .then(function (r) {
        if (r && r.ok) {
          form.reset(); resetFile(); if (dateEl) dateEl.type = 'text';
          say('Thank you, ' + esc(data.name) + '! Your inquiry has been received. Our team will contact you shortly to confirm availability and price.', 'success');
          return;
        }
        if (r && r.error === 'upload_failed') { progress(null); return say('The file upload didn\'t finish. Please try again.', 'error'); }
        say('Something went wrong. Please try again or call <a href="tel:+12123003597">+1 (212) 300-3597</a> / email <a href="mailto:nycballoonshop@gmail.com">nycballoonshop@gmail.com</a>.', 'error');
      })
      .catch(function (err) {
        progress(null); if (fileEl && fileEl.files && fileEl.files[0] && fileBtn) fileBtn.textContent = 'Change';
        if (err && (err.code === 'bad_file' || err.code === 'file_too_big')) return say('This file type can\'t be uploaded. Please attach an image, video, PDF, Word or Excel file.', 'error');
        say('Connection problem. Please try again or call <a href="tel:+12123003597">+1 (212) 300-3597</a>.', 'error');
      })
      .then(function () { btn.disabled = false; btn.classList.remove('is-busy'); });
  });
})();
