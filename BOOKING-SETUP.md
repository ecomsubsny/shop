# Booking calendar – connect it to Google Calendar

The booking calendar on the website (section `#book`) runs in **preview mode** until it is connected.
In preview mode, bookings are only saved in the visitor's own browser, so you can test it, but nothing reaches you.

Once connected:
- Every booking becomes an event in your Google Calendar.
- A time that already has an event in that calendar shows as **Booked** and can't be booked again.
  This includes events you add yourself, e.g. "Closed" or a phone order.
- Two people booking the same time at the same second are handled safely: the second one gets "this time was just booked".
- You get an email for every booking. The customer gets a Google Calendar invite.

## One-time setup (about 10 minutes)

1. Sign in to the Google account whose calendar should receive bookings.
   This should be the account for nycballoonshop@gmail.com.
2. Set the calendar's time zone to **New York (Eastern Time)**: Google Calendar → Settings → Time zone.
3. Create the backend script:
   1. Go to **https://script.google.com** and click **New project**.
   2. Name it "NYC Balloon Shop Booking".
   3. Delete the sample code, then paste everything from `google-apps-script/Code.gs` (in this repository).
   4. Click **Save**.
4. Allow it to use your calendar:
   1. In the toolbar, choose the function **testSetup** and click **Run**.
   2. Click **Review permissions**, choose your account, then **Advanced → Go to project → Allow**.
   3. The log should show your calendar name.
5. Deploy it as a web app:
   1. Click **Deploy → New deployment**.
   2. Click the gear icon and choose **Web app**.
   3. Set **Execute as:** *Me*.
   4. Set **Who has access:** *Anyone*. This is required so website visitors can see free times. They only see free/busy, never your event details.
   5. Click **Deploy** and copy the **Web app URL**. It ends with `/exec`.
6. Put that URL into `index.html`, in the line near the bottom:
   ```html
   <script>window.NYC_BOOKING = { apiUrl: "PASTE-THE-/exec-URL-HERE" };</script>
   ```
   Commit and push. The preview banner disappears and live availability loads from Google Calendar.

## Changing the rules

Edit `CONFIG` at the top of `Code.gs`. After any change, deploy the new version: **Deploy → Manage deployments → Edit → Version: New version → Deploy**. The URL stays the same.

| Setting | Default | Meaning |
|---|---|---|
| `CALENDAR_ID` | `primary` | Which calendar is used. A separate "Bookings" calendar is recommended. Copy its ID from that calendar's settings. |
| `OPEN_HOUR` / `CLOSE_HOUR` | 0 / 24 | 24-hour booking: first slot 12 AM, last slot 11 PM |
| `SLOT_MINUTES` | 60 | Length of each booking |
| `MIN_NOTICE_HOURS` | 3 | How soon before a time it can still be booked |
| `MAX_DAYS_AHEAD` | 60 | How far ahead people can book |
| `NOTIFY_EMAIL` | nycballoonshop@gmail.com | Who gets the new-booking email |
| `INVITE_CUSTOMER` | true | Send the customer a calendar invite |

**Note on `CALENDAR_ID`:** every event in the chosen calendar blocks that time, including all-day events. If you use your main calendar, personal all-day events (birthdays, reminders) will block whole days. A dedicated "Bookings" calendar avoids that.

The hero inquiry form (`#inquiry`) uses the same backend: picking a date loads the free times, and sending the form creates the calendar event (address optional there).

## Blocking time manually
Add any event to the calendar (for example "Closed" or "Fully booked") and those times disappear from the website automatically.

## Inquiry form -> Sheet + email (Party Balloons formula, NYC shop only)

The inquiry form on every page now sends `action:"inquiry"` with the full
source page URL. The backend (`google-apps-script/Code.gs`):

- writes the query to the Sheet **"NYC Balloon Shop Customer Inquiries"**
  in the Drive of **nycballoonshop@gmail.com** (tab `Inquiries`, same 12
  columns as the Party Balloons Sheet, newest row on top, source page in
  column B). The Sheet is auto-created on the first inquiry if missing.
- emails the query to **nycballoonshop@gmail.com** only, with the source
  page in the subject and body. No other website/email is touched.
- links the attached design photo from that account's Drive folder.

### One-time redeploy (needed once, ~2 minutes, same URL)
The live web app still runs the old code until this is done:
1. Sign in to Google as **nycballoonshop@gmail.com**, open
   https://script.google.com and open the "NYC Balloon Shop Booking" project.
2. Replace all code with `google-apps-script/Code.gs` from this repository, Save.
3. Run **testSetup** once and Allow the permissions (Sheets/Drive/Gmail).
   The log shows the Inquiry Sheet link.
4. **Deploy -> Manage deployments -> Edit (pencil) -> Version: New version
   -> Deploy.** The `/exec` URL stays the same, nothing on the website changes.
5. Test: submit the form on https://nycballoonshop.com/ - a row appears at
   the top of the Sheet and an email arrives at nycballoonshop@gmail.com,
   both naming the source page.
