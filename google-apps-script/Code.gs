/**
 * NYC Balloon Shop – Booking backend (Google Apps Script)
 * ------------------------------------------------------
 * Connects the website booking calendar to Google Calendar.
 *  - GET  ?action=availability&from=YYYY-MM-DD&to=YYYY-MM-DD
 *         → which time slots are free (based on events in your Google Calendar)
 *  - POST {action:"book", ...}  (sent as text/plain JSON)
 *         → re-checks the slot under a lock and creates the calendar event.
 *           If the time is already taken, it returns {ok:false, error:"taken"}.
 *
 * Only start/end availability is exposed – event titles and details stay private.
 * Setup steps: see BOOKING-SETUP.md in the website repository.
 */

const CONFIG = {
  CALENDAR_ID: 'primary',            // or a dedicated calendar's ID, e.g. "abc123@group.calendar.google.com"
  TIMEZONE: 'America/New_York',
  OPEN_HOUR: 0,                      // first slot starts 12:00 AM (midnight) – 24-hour booking
  CLOSE_HOUR: 24,                    // last slot ends at midnight
  SLOT_MINUTES: 60,                  // length of each booking slot
  MIN_NOTICE_HOURS: 3,               // can't book less than 3 hours ahead
  MAX_DAYS_AHEAD: 60,                // booking window
  NOTIFY_EMAIL: 'nycballoonshop@gmail.com', // owner notification ('' to turn off)
  INVITE_CUSTOMER: true,             // add the customer as a guest so they get a calendar invite
  UPLOAD_FOLDER_NAME: 'NYC Balloon Shop – Customer Files', // Google Drive folder for customer attachments
  UPLOAD_MAX_GB: 5,                  // safety cap per file (videos are fine)
  UPLOADS_PER_HOUR: 60,              // abuse guard: max uploads started per hour
  EMAIL_ATTACH_MAX_MB: 15,           // files up to this size are also attached to the notification email
  INQUIRY_SHEET_TITLE: 'NYC Balloon Shop Customer Inquiries', // Sheet auto-created in this account's Drive
  INQUIRY_TAB: 'Inquiries'
};

const SERVICES = [
  'Balloon Delivery',
  'Balloon Decoration & Installation',
  'Balloon Arch / Column Setup',
  'Corporate Event Balloons',
  'Consultation Call'
];

/* ---------------- HTTP handlers ---------------- */

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p.action === 'availability') {
      return json_(Object.assign({ ok: true }, getAvailability_(p.from, p.to)));
    }
    return json_({ ok: true, service: 'NYC Balloon Shop booking API', config: publicConfig_() });
  } catch (err) {
    return json_({ ok: false, error: 'server', message: String(err) });
  }
}

function doPost(e) {
  try {
    let data = {};
    try { data = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { data = {}; }
    // Party Balloons formula: a plain form-encoded POST (no JSON action)
    // is also accepted as an inquiry, same fields as the other websites.
    if (!data.action && e && e.parameter && (e.parameter.name || e.parameter.email)) {
      data = Object.assign({ action: 'inquiry' }, e.parameter);
    }
    if (data.action === 'inquiry') return json_(inquiry_(data));
    if (data.action === 'book') return json_(book_(data));
    if (data.action === 'upload_start') return json_(uploadStart_(data));
    if (data.action === 'upload_chunk') return json_(uploadChunk_(data));
    return json_({ ok: false, error: 'bad_request' });
  } catch (err) {
    return json_({ ok: false, error: 'server', message: String(err) });
  }
}


/* ---------------- Inquiry form -> Sheet + email (Party Balloons formula) ----------------
 * Same system as the Party Balloons websites, but ONLY for NYC Balloon Shop:
 *  - Row in "NYC Balloon Shop Customer Inquiries" Sheet in THIS account's
 *    Drive (nycballoonshop@gmail.com), tab "Inquiries", newest first.
 *    The Sheet is auto-created on the first inquiry if it does not exist.
 *  - Email to nycballoonshop@gmail.com naming the source page.
 *  - Attachment (already uploaded to this account's Drive) linked in both;
 *    a base64 design_data photo is also accepted and saved to Drive.
 * Columns match the Party Balloons Sheet exactly:
 * Timestamp | Source page | Name | Email | Phone | Event date |
 * Delivery ZIP | Occasion | Balloons | Message | Design photo link | Email sent?
 */
const INQUIRY_HEADERS = ['Timestamp','Source page','Name','Email','Phone','Event date','Delivery ZIP','Occasion','Balloons','Message','Design photo link','Email sent?'];

function inquirySheet_() {
  const props = PropertiesService.getScriptProperties();
  let ss = null;
  const id = props.getProperty('INQUIRY_SHEET_ID');
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (err) { ss = null; } }
  if (!ss) {
    const found = DriveApp.getFilesByName(CONFIG.INQUIRY_SHEET_TITLE);
    while (found.hasNext()) {
      const f = found.next();
      if (f.getMimeType() === MimeType.GOOGLE_SHEETS && !f.isTrashed()) { ss = SpreadsheetApp.openById(f.getId()); break; }
    }
  }
  if (!ss) ss = SpreadsheetApp.create(CONFIG.INQUIRY_SHEET_TITLE);
  props.setProperty('INQUIRY_SHEET_ID', ss.getId());
  let sheet = ss.getSheetByName(CONFIG.INQUIRY_TAB);
  if (!sheet) sheet = ss.insertSheet(CONFIG.INQUIRY_TAB);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, INQUIRY_HEADERS.length).setValues([INQUIRY_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function inquiry_(d) {
  // Honeypot spam filter (same as Party Balloons): drop silently.
  if (String(d.website || '').trim() !== '') return { ok: true };
  const clean = function (v, max) { return String(v || '').trim().slice(0, max || 500); };
  const q = {
    source_page: clean(d.source_page || d.page || d.source, 300),
    name: clean(d.name, 120), email: clean(d.email, 160),
    phone: clean(d.cell_phone || d.phone, 40),
    event_date: clean(d.event_date || d.date, 40),
    delivery_zip: clean(d.delivery_zip || d.zip, 20),
    occasion: clean(d.occasion || d.service, 120),
    balloons: clean(Array.isArray(d['balloons[]']) ? d['balloons[]'].join(', ') : (d.balloons || d.placement), 200),
    message: clean(d.message || d.notes, 3000)
  };
  if (!q.name && !q.email && !q.phone) return { ok: false, error: 'missing_fields' };

  // Design photo / attachment link
  let photoLink = '';
  try {
    if (d.upload && d.upload.url) {
      const up = finishedUpload_(String(d.upload.url), Number(d.upload.size) || 0);
      if (!up) return { ok: false, error: 'upload_failed' };
      photoLink = up.getUrl();
      try { up.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (err) {}
    } else if (d.design_data) {
      const m = String(d.design_data).match(/^data:([^;]+);base64,(.*)$/);
      if (m) {
        const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], clean(d.design_name, 120) || 'design');
        const folder = getOrCreateFolder_('Customer Inquiry Designs');
        const file = folder.createFile(blob);
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        photoLink = file.getUrl();
      }
    }
  } catch (err) { photoLink = 'photo upload failed: ' + err.message; }

  const row = [new Date(), q.source_page, q.name, q.email, q.phone, q.event_date,
               q.delivery_zip, q.occasion, q.balloons, q.message, photoLink, ''];
  const sheet = inquirySheet_();
  sheet.insertRowAfter(1);  // newest inquiry on top, older ones move down
  sheet.getRange(2, 1, 1, row.length).setValues([row]);

  try {
    MailApp.sendEmail({
      to: CONFIG.NOTIFY_EMAIL,  // nycballoonshop@gmail.com only
      replyTo: q.email || CONFIG.NOTIFY_EMAIL,
      subject: 'New inquiry (' + (q.source_page || 'nycballoonshop.com') + ') — ' + (q.name || 'no name'),
      body:
        'Name: ' + q.name + '\n' +
        'Email: ' + q.email + '\n' +
        'Phone: ' + q.phone + '\n' +
        'Event date: ' + q.event_date + '\n' +
        'Delivery ZIP: ' + q.delivery_zip + '\n' +
        'Occasion: ' + q.occasion + '\n' +
        'Balloons: ' + q.balloons + '\n' +
        'Message: ' + q.message + '\n' +
        'Design photo: ' + (photoLink || 'none') + '\n' +
        'Source page: ' + q.source_page
    });
    row[11] = 'yes';
  } catch (err) { row[11] = 'email failed: ' + err.message; }
  sheet.getRange(2, 12).setValue(row[11]);
  return { ok: true, email: row[11] };
}

function getOrCreateFolder_(name) {
  const found = DriveApp.getFoldersByName(name);
  return found.hasNext() ? found.next() : DriveApp.createFolder(name);
}

/* ---------------- Availability ---------------- */

function getAvailability_(from, to) {
  const tz = CONFIG.TIMEZONE;
  const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const last = addDays_(today, CONFIG.MAX_DAYS_AHEAD);
  if (!isDate_(from) || from < today) from = today;
  if (!isDate_(to) || to > last) to = last;
  if (to < from) return { config: publicConfig_(), days: {} };

  const rangeStart = at_(from, '00:00');
  const rangeEnd = at_(addDays_(to, 1), '00:00');
  const busy = busyIntervals_(rangeStart, rangeEnd);
  const earliest = Date.now() + CONFIG.MIN_NOTICE_HOURS * 3600 * 1000;

  const days = {};
  for (let d = from; d <= to; d = addDays_(d, 1)) {
    days[d] = slotTimes_().map(function (t) {
      const s = at_(d, t).getTime();
      const e = s + CONFIG.SLOT_MINUTES * 60000;
      const free = s >= earliest && !busy.some(function (b) { return b[0] < e && b[1] > s; });
      return { t: t, ok: free };
    });
  }
  return { config: publicConfig_(), days: days };
}

function busyIntervals_(start, end) {
  return getCalendar_().getEvents(start, end).map(function (ev) {
    return [ev.getStartTime().getTime(), ev.getEndTime().getTime()];
  });
}

/* ---------------- Booking ---------------- */

function book_(d) {
  // Spam trap: real visitors never fill the hidden "website" field.
  if (d.website) return { ok: true };

  const clean = function (v, max) { return String(v || '').trim().slice(0, max || 200); };
  const b = {
    date: clean(d.date, 10), time: clean(d.time, 5),
    name: clean(d.name, 80), phone: clean(d.phone, 30), email: clean(d.email, 120),
    service: clean(d.service, 60), address: clean(d.address, 200), zip: clean(d.zip, 10),
    notes: clean(d.notes, 1000), placement: clean(d.placement, 40)
  };

  if (!isDate_(b.date) || slotTimes_().indexOf(b.time) === -1) return { ok: false, error: 'bad_slot' };
  const fromInquiry = String(d.source || '') === 'inquiry';   // hero inquiry form: address is optional
  if (!b.name || !b.phone || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email) || (!b.address && !fromInquiry) || !/^\d{5}$/.test(b.zip)) {
    return { ok: false, error: 'missing_fields' };
  }
  if (!b.service) b.service = SERVICES[0];

  const tz = CONFIG.TIMEZONE;
  const start = at_(b.date, b.time);
  const end = new Date(start.getTime() + CONFIG.SLOT_MINUTES * 60000);
  const lastDay = addDays_(Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'), CONFIG.MAX_DAYS_AHEAD);
  if (start.getTime() < Date.now() + CONFIG.MIN_NOTICE_HOURS * 3600 * 1000 || b.date > lastDay) {
    return { ok: false, error: 'too_soon' };
  }

  // Optional customer file (image, video, PDF, Word, Excel …) – already uploaded to Google Drive by the browser.
  let upload = null;
  if (d.upload && d.upload.url) {
    upload = finishedUpload_(String(d.upload.url), Number(d.upload.size) || 0);
    if (!upload) return { ok: false, error: 'upload_failed' };
  }

  // Lock so two people pressing "Book" at the same moment can't both get the slot.
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'busy_try_again' };
  try {
    const cal = getCalendar_();
    if (cal.getEvents(start, end).length > 0) return { ok: false, error: 'taken' };

    const description = [
      'Booked from the NYC Balloon Shop website' + (fromInquiry ? ' (inquiry form)' : ' (booking calendar)'),
      '',
      'Service: ' + b.service,
      'Name: ' + b.name,
      'Phone: ' + b.phone,
      'Email: ' + b.email,
      'Address: ' + (b.address ? b.address + ', ' : '') + b.zip,
      'Balloons are for: ' + (b.placement || '—'),
      'Notes: ' + (b.notes || '—'),
      'Attachment: ' + (upload ? upload.getName() + '\n  ' + upload.getUrl() : '—')
    ].join('\n');

    const options = { description: description, location: (b.address ? b.address + ', ' : '') + 'New York, NY ' + b.zip };
    if (CONFIG.INVITE_CUSTOMER) { options.guests = b.email; options.sendInvites = true; }
    const ev = cal.createEvent('🎈 ' + b.service + ' – ' + b.name, start, end, options);

    if (CONFIG.NOTIFY_EMAIL) {
      const when = Utilities.formatDate(start, tz, "EEEE, MMMM d, yyyy 'at' h:mm a") + ' (ET)';
      const mail = {
        to: CONFIG.NOTIFY_EMAIL,
        replyTo: b.email,
        subject: 'New booking: ' + b.service + ' – ' + when,
        body: 'New website booking for ' + when + '\n\n' + description
      };
      // small files are attached to the email as well; every file is linked from Google Drive
      if (upload && upload.getSize() <= CONFIG.EMAIL_ATTACH_MAX_MB * 1024 * 1024) {
        try { mail.attachments = [upload.getBlob()]; } catch (err) { /* link is in the body */ }
      }
      MailApp.sendEmail(mail);
    }
    return { ok: true, id: ev.getId() };
  } finally {
    lock.releaseLock();
  }
}

/* ---------------- Customer file uploads (Google Drive) ----------------
 * 1. upload_start: creates a resumable Google Drive upload session in the shop's folder.
 * 2. The browser sends the file straight to that session (or in chunks through upload_chunk).
 * 3. book: confirms the upload finished and links the file in the calendar event and email.
 */

const UPLOAD_URL_PREFIX = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&upload_id=';

function uploadFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('UPLOAD_FOLDER_ID');
  if (id) {
    try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (err) { /* recreate */ }
  }
  const folder = DriveApp.createFolder(CONFIG.UPLOAD_FOLDER_NAME);
  props.setProperty('UPLOAD_FOLDER_ID', folder.getId());
  return folder;
}

function allowedFile_(name, type) {
  return /^(image|video)\//.test(type) ||
    /^(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.|application\/vnd\.ms-|text\/csv)/.test(type) ||
    /\.(pdf|docx?|xlsx?|csv|pptx?|png|jpe?g|gif|webp|heic|heif|svg|mp4|mov|m4v|avi|webm|3gp|mkv|wmv)$/i.test(name);
}

function uploadStart_(d) {
  const size = Number(d.size) || 0;
  const name = String(d.name || 'attachment').replace(/[\\/:*?"<>|]/g, '_').slice(0, 120);
  const type = String(d.type || 'application/octet-stream').slice(0, 100);
  if (!size || size > CONFIG.UPLOAD_MAX_GB * 1024 * 1024 * 1024) return { ok: false, error: 'file_too_big' };
  if (!allowedFile_(name, type)) return { ok: false, error: 'bad_file' };

  const cache = CacheService.getScriptCache();
  const count = Number(cache.get('uploads_started') || 0);
  if (count >= CONFIG.UPLOADS_PER_HOUR) return { ok: false, error: 'busy_try_again' };
  cache.put('uploads_started', String(count + 1), 3600);

  const label = [String(d.date || '').slice(0, 10), String(d.customer || '').replace(/[\\/:*?"<>|]/g, '_').slice(0, 60)]
    .filter(String).join(' – ');
  const meta = { name: (label ? label + ' – ' : '') + name, parents: [uploadFolder_().getId()] };
  const headers = {
    Authorization: 'Bearer ' + ScriptApp.getOAuthToken(),
    'X-Upload-Content-Type': type,
    'X-Upload-Content-Length': String(size)
  };
  const origin = String(d.origin || '');
  if (/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(origin)) headers.Origin = origin; // lets the browser upload directly
  const res = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable', {
    method: 'post', contentType: 'application/json; charset=UTF-8', payload: JSON.stringify(meta),
    headers: headers, muteHttpExceptions: true
  });
  const h = res.getHeaders();
  const loc = h.Location || h.location;
  if (res.getResponseCode() !== 200 || !loc) return { ok: false, error: 'server', message: res.getContentText().slice(0, 300) };
  return { ok: true, uploadUrl: loc, chunk: 8 * 1024 * 1024 };
}

function validUploadUrl_(url) { return url.indexOf(UPLOAD_URL_PREFIX) === 0; }

// Fallback path: the browser sends 8 MB pieces here and they are forwarded to the Drive session.
function uploadChunk_(d) {
  const url = String(d.uploadUrl || '');
  if (!validUploadUrl_(url)) return { ok: false, error: 'bad_request' };
  const bytes = Utilities.base64Decode(String(d.data || ''));
  const start = Number(d.offset) || 0, total = Number(d.total) || 0;
  if (!bytes.length || !total) return { ok: false, error: 'bad_request' };
  const res = UrlFetchApp.fetch(url, {
    method: 'put', contentType: 'application/octet-stream', payload: bytes,
    headers: { 'Content-Range': 'bytes ' + start + '-' + (start + bytes.length - 1) + '/' + total },
    muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  if (code === 308) return { ok: true, done: false };
  if (code === 200 || code === 201) return { ok: true, done: true };
  return { ok: false, error: 'upload_failed', code: code };
}

// Confirms a finished upload and returns the Drive file (only files inside the shop's upload folder).
function finishedUpload_(url, size) {
  if (!validUploadUrl_(url) || !size) return null;
  const res = UrlFetchApp.fetch(url, { method: 'put', payload: '', headers: { 'Content-Range': 'bytes */' + size }, muteHttpExceptions: true });
  const code = res.getResponseCode();
  if (code !== 200 && code !== 201) return null;
  let id = '';
  try { id = JSON.parse(res.getContentText()).id; } catch (err) { return null; }
  const file = DriveApp.getFileById(id);
  const folderId = uploadFolder_().getId();
  const parents = file.getParents();
  while (parents.hasNext()) { if (parents.next().getId() === folderId) return file; }
  return null;
}

/* ---------------- Helpers ---------------- */

function getCalendar_() {
  const cal = CONFIG.CALENDAR_ID === 'primary'
    ? CalendarApp.getDefaultCalendar()
    : CalendarApp.getCalendarById(CONFIG.CALENDAR_ID);
  if (!cal) throw new Error('Calendar not found: ' + CONFIG.CALENDAR_ID);
  return cal;
}

function slotTimes_() {
  const out = [];
  for (let m = CONFIG.OPEN_HOUR * 60; m + CONFIG.SLOT_MINUTES <= CONFIG.CLOSE_HOUR * 60; m += CONFIG.SLOT_MINUTES) {
    out.push(('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2));
  }
  return out;
}

function publicConfig_() {
  return {
    tz: CONFIG.TIMEZONE, open: CONFIG.OPEN_HOUR, close: CONFIG.CLOSE_HOUR, slot: CONFIG.SLOT_MINUTES,
    notice: CONFIG.MIN_NOTICE_HOURS, daysAhead: CONFIG.MAX_DAYS_AHEAD, services: SERVICES
  };
}

function at_(dateStr, timeStr) {
  return Utilities.parseDate(dateStr + ' ' + timeStr, CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm');
}

function addDays_(dateStr, n) {
  const p = dateStr.split('-').map(Number);
  return new Date(Date.UTC(p[0], p[1] - 1, p[2] + n)).toISOString().slice(0, 10);
}

function isDate_(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Run once from the editor to grant permissions and check everything works. */
function testSetup() {
  const today = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd');
  const r = getAvailability_(today, addDays_(today, 2));
  Logger.log('Calendar: ' + getCalendar_().getName());
  Logger.log('Upload folder: ' + uploadFolder_().getUrl());
  Logger.log('Inquiry Sheet: ' + inquirySheet_().getParent().getUrl());
  Logger.log(JSON.stringify(r.days, null, 1));
}
