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
  INVITE_CUSTOMER: true              // add the customer as a guest so they get a calendar invite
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
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (data.action !== 'book') return json_({ ok: false, error: 'bad_request' });
    return json_(book_(data));
  } catch (err) {
    return json_({ ok: false, error: 'server', message: String(err) });
  }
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

  // Optional customer file (image / PDF / Word / Excel, max 10 MB) – emailed to the shop.
  let attachment = null;
  if (d.file && d.file.data) {
    const ALLOWED = /^(image\/|application\/pdf$|application\/msword$|application\/vnd\.openxmlformats-officedocument\.(wordprocessingml|spreadsheetml)|application\/vnd\.ms-excel$|text\/csv$)/;
    const type = String(d.file.type || '');
    const name = clean(d.file.name, 120).replace(/[\\/:*?"<>|]/g, '_') || 'attachment';
    if (!ALLOWED.test(type) && !/\.(pdf|docx?|xlsx?|csv|png|jpe?g|gif|webp|heic)$/i.test(name)) return { ok: false, error: 'bad_file' };
    const bytes = Utilities.base64Decode(String(d.file.data));
    if (bytes.length > 10 * 1024 * 1024) return { ok: false, error: 'file_too_big' };
    attachment = Utilities.newBlob(bytes, type || 'application/octet-stream', name);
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
      'Attachment: ' + (attachment ? attachment.getName() + ' (sent to ' + (CONFIG.NOTIFY_EMAIL || 'owner') + ' by email)' : '—')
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
      if (attachment) mail.attachments = [attachment];
      MailApp.sendEmail(mail);
    }
    return { ok: true, id: ev.getId() };
  } finally {
    lock.releaseLock();
  }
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
  Logger.log(JSON.stringify(r.days, null, 1));
}
