/**
 * Lucid Customer Discovery Waitlist — $0 Google Sheets + Apps Script Backend
 * --------------------------------------------------------------------------
 * Runs on a regular free Gmail / Google Sheets account (NO Google Cloud billing).
 *
 * Setup (5 minutes):
 *   1. Create a new Google Sheet (e.g. "Lucid Waitlist & Discovery CRM").
 *   2. Open Extensions -> Apps Script, delete the placeholder code, paste this file.
 *   3. Update FOUNDER_NAME, FOUNDER_EMAIL, and optional BOOKING_URL below.
 *   4. Click Deploy -> New deployment -> Web app:
 *        - Execute as: Me
 *        - Who has access: Anyone
 *   5. Copy the Web App URL into .env as REACT_APP_WAITLIST_ENDPOINT.
 */

var SHEET_NAME = 'Waitlist';
var FOUNDER_NAME = 'Clyde';
var FOUNDER_EMAIL = 'clydetadiwa8@gmail.com'; // Receives instant alerts when someone opts into a 15-min chat
var SITE_URL = 'https://mylucid.space';
var BOOKING_URL = ''; // Optional: paste your free Cal.com or Calendly 15-min discovery link

var SEND_WELCOME_EMAIL = true;
var NOTIFY_FOUNDER_ON_CHAT_OPTIN = true;

var HEADERS = [
  'Timestamp',
  'Email',
  'Role',
  'Hardest Subject / Exam',
  'Current Workaround',
  'Open to 15-min Chat',
  'CTA Source',
  'Tried Live Demo',
  'Demo Subject Tried',
  'UTM Source',
  'UTM Medium',
  'UTM Campaign',
  'UTM Content',
  'Referral Code',
  'Referrer',
  // --- Founder Customer Discovery CRM Columns (manual notes) ---
  'Founder Status',
  'Pain Score (1-5)',
  'Interview Notes',
];

function getOrCreateSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);

    var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#0F766E');
    headerRange.setFontColor('#FFFFFF');
  }

  return sheet;
}

function findRowByEmail_(sheet, normalizedEmail) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;

  var emailColumn = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
  for (var i = 0; i < emailColumn.length; i++) {
    var cellValue = String(emailColumn[i][0] || '').trim().toLowerCase();
    if (cellValue === normalizedEmail) {
      return i + 2; // 1-indexed row number
    }
  }
  return -1;
}

function sendWelcomeEmail_(email) {
  if (!SEND_WELCOME_EMAIL) return;
  try {
    var subject = 'Your Lucid early access spot + 5-Minute Visual Memory Cheat Sheet';
    var body = [
      'Hey — ' + FOUNDER_NAME + ' here, founder of Lucid.',
      '',
      'You are officially on the founding early access list! We built Lucid because most students waste hours rereading dense lecture slides and rambling AI chats—only to blank out on exam day.',
      '',
      'While we prepare your cohort invite, here is your free 5-Minute Visual Memory Cheat Sheet (you can read it or save it as a PDF):',
      SITE_URL + '/lucid-visual-memory-guide.html',
      '',
      'Quick question while you are in line: what is the #1 class, topic, or exam giving you a headache this week?',
      '',
      'Just hit reply with one sentence — I read every single reply personally, and it directly decides which subjects we unlock first.',
      '',
      'Talk soon,',
      FOUNDER_NAME + ' · Founder, Lucid',
      SITE_URL,
    ].join('\n');

    MailApp.sendEmail({
      to: email,
      subject: subject,
      body: body,
      name: FOUNDER_NAME + ' from Lucid',
      replyTo: FOUNDER_EMAIL,
    });
  } catch (err) {
    // Do not fail signup if daily free Gmail quota (100/day) is reached
    Logger.log('Welcome email skipped: ' + err);
  }
}

function sendFounderAlert_(payload) {
  if (!NOTIFY_FOUNDER_ON_CHAT_OPTIN || !FOUNDER_EMAIL) return;
  try {
    var subject = '[Lucid Earlyvangelist] 15-min chat opt-in: ' + payload.email;
    var lines = [
      'Someone on the Lucid waitlist opted into a 15-minute Customer Discovery chat!',
      '',
      'Email: ' + payload.email,
      'Role: ' + (payload.role || '(not set)'),
      'Hardest Subject / Exam: ' + (payload.hardestSubject || '(not set)'),
      'Current Workaround: ' + (payload.currentWorkaround || '(not set)'),
      'Tried Live Demo: ' + (payload.demoInteracted ? 'Yes (' + (payload.demoSubjectTried || 'yes') + ')' : 'No'),
      'CTA Source: ' + (payload.ctaSource || ''),
      'Ad UTM: ' + [payload.utmSource, payload.utmCampaign, payload.utmContent].filter(Boolean).join(' / '),
      '',
      'Tip (Steve Blank Phase 2): Reach out within 24h while their study pain is fresh. Ask about their current workflow and listen 80% of the time!',
    ];
    if (BOOKING_URL) {
      lines.push('Booking link: ' + BOOKING_URL);
    }

    MailApp.sendEmail({
      to: FOUNDER_EMAIL,
      subject: subject,
      body: lines.join('\n'),
    });
  } catch (err) {
    Logger.log('Founder alert skipped: ' + err);
  }
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doGet() {
  return jsonResponse_({
    ok: true,
    service: 'lucid-waitlist',
    status: 'ready',
  });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);

    var rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var payload = JSON.parse(rawBody);

    var email = String(payload.email || '').trim().toLowerCase();
    if (!email || email.indexOf('@') === -1 || email.indexOf('.') === -1) {
      return jsonResponse_({ ok: false, error: 'Please enter a valid email address.' });
    }

    var sheet = getOrCreateSheet_();
    var action = String(payload.action || 'signup');
    var existingRow = findRowByEmail_(sheet, email);

    if (action === 'discovery') {
      if (existingRow === -1) {
        sheet.appendRow([
          new Date(),
          email,
          payload.role || '',
          payload.hardestSubject || '',
          payload.currentWorkaround || '',
          payload.openToChat ? 'Yes' : 'No',
          payload.ctaSource || '',
          payload.demoInteracted ? 'Yes' : 'No',
          payload.demoSubjectTried || '',
          payload.utmSource || '',
          payload.utmMedium || '',
          payload.utmCampaign || '',
          payload.utmContent || '',
          payload.referralCode || '',
          payload.referrer || '',
          payload.openToChat ? 'Priority Chat' : 'New',
          '',
          '',
        ]);
      } else {
        // Update Step 2 discovery columns (cols 3-6) and refresh demo/status info
        sheet.getRange(existingRow, 3, 1, 4).setValues([
          [
            payload.role || '',
            payload.hardestSubject || '',
            payload.currentWorkaround || '',
            payload.openToChat ? 'Yes' : 'No',
          ],
        ]);

        if (payload.openToChat) {
          var currentStatus = String(sheet.getRange(existingRow, 16).getValue() || '');
          if (!currentStatus || currentStatus === 'New') {
            sheet.getRange(existingRow, 16).setValue('Priority Chat');
          }
        }
      }

      if (payload.openToChat) {
        sendFounderAlert_(payload);
      }

      return jsonResponse_({ ok: true, status: 'updated' });
    }

    // Default action: 'signup' (Step 1)
    if (existingRow !== -1) {
      return jsonResponse_({ ok: true, status: 'already_registered' });
    }

    sheet.appendRow([
      new Date(),
      email,
      '',
      '',
      '',
      '',
      payload.ctaSource || '',
      payload.demoInteracted ? 'Yes' : 'No',
      payload.demoSubjectTried || '',
      payload.utmSource || '',
      payload.utmMedium || '',
      payload.utmCampaign || '',
      payload.utmContent || '',
      payload.referralCode || '',
      payload.referrer || '',
      'New',
      '',
      '',
    ]);

    sendWelcomeEmail_(email);

    return jsonResponse_({ ok: true, status: 'created' });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: 'Unable to save right now. Please try again.',
      detail: String(err),
    });
  } finally {
    lock.releaseLock();
  }
}
