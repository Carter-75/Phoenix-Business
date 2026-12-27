// Mail for the checker, built on the Phoenix Mail conventions: Zoho
// SMTP, the shared footer shape from the mail platform (signature,
// subject-word notice, AI disclosure, legal line), and an HMAC-signed
// unsubscribe link whose handling mirrors the platform suppression
// store. Credentials come only from environment variables. When no
// SMTP credentials are configured the service runs in stub mode: it
// composes the email, hands the HTML back to the caller for storage,
// and reports the send as stubbed instead of pretending it went out.
const crypto = require('node:crypto');
const nodemailer = require('nodemailer');

// The checker lives on the main site now (moved Dec 26, 2026): the
// invite link and the unsubscribe links in these emails point at
// phoenixwebsites.ai, where the moved engine serves both.
const CHECKER_URL = 'https://phoenixwebsites.ai/audit';
const SITE_URL = 'https://phoenixwebsites.ai';

// Copied verbatim from the Phoenix Mail platform
// (backend/services/subject-word-notice.js, general context) so every
// automated Phoenix email says the same thing the same way.
const SUBJECT_WORD_NOTICE = 'Contacting us? New inquiry: include NEW in the subject. Replying to outreach: OUTREACH. About an existing order or project: ORDER. Under our communication policy, email without the subject word may not be routed or read.';
const AI_DISCLOSURE = 'This email was written by an AI assistant for Phoenix Websites AI. If you would rather talk with a human, just say so in your reply and Carter will take over personally.';

const CHECKER_INVITE_HTML = `<p style="font-size: 12px; color: #555; line-height: 1.6; font-family: sans-serif;">Free website check: see how your own site scores at <a href="${CHECKER_URL}" style="color: #EA580C; text-decoration: underline;">phoenixwebsites.ai/audit</a></p>`;
const CHECKER_INVITE_TEXT = `Free website check: see how your own site scores at ${CHECKER_URL}`;

function signingKey() {
  return process.env.UNSUBSCRIBE_SECRET || process.env.SMTP_PASS || 'unset-secret';
}

function signEmail(email) {
  return crypto.createHmac('sha256', signingKey()).update(String(email).toLowerCase()).digest('hex');
}

function verifyEmailSig(email, sig) {
  if (!email || !sig) return false;
  const expected = signEmail(email);
  if (sig.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

function unsubscribeUrl(email) {
  return `${SITE_URL}/api/unsubscribe?email=${encodeURIComponent(String(email).toLowerCase())}&sig=${signEmail(email)}`;
}

function footerHtml(email) {
  return `
    <br>
    <p style="font-family: sans-serif; color: #222;">Carter Moyer<br>Phoenix Websites AI</p>
    ${CHECKER_INVITE_HTML}
    <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
    <p style="font-size: 11px; color: #999; line-height: 1.5; font-family: sans-serif;">${SUBJECT_WORD_NOTICE}</p>
    <p style="font-size: 11px; color: #999; line-height: 1.5; font-family: sans-serif;">${AI_DISCLOSURE}</p>
    <p style="font-size: 11px; color: #999; line-height: 1.5; font-family: sans-serif;">
      <strong>Legal Disclosure:</strong> This communication is from Carter Moyer at Phoenix Websites AI.<br>
      You received it because you asked for a website report at phoenixwebsites.ai/audit.<br>
      <a href="${unsubscribeUrl(email)}" style="color: #EA580C; text-decoration: underline;">Opt-out of future communications</a>
    </p>`;
}

function footerText(email) {
  return [
    '',
    'Carter Moyer',
    'Phoenix Websites AI',
    CHECKER_INVITE_TEXT,
    '',
    SUBJECT_WORD_NOTICE,
    AI_DISCLOSURE,
    `Opt out of future communications: ${unsubscribeUrl(email)}`
  ].join('\n');
}

function canSend() {
  return !!(process.env.SMTP_USER && process.env.SMTP_PASS);
}

function transporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtppro.zoho.com',
    port: parseInt(process.env.SMTP_PORT || '465', 10),
    secure: (process.env.SMTP_SECURE || 'true') !== 'false',
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 15000,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
}

async function deliver({ to, subject, html, text, attachments }) {
  if (!canSend()) {
    console.log(`[Mail] STUB MODE: composed email to ${to} with subject "${subject}" (no SMTP credentials configured).`);
    return { stubbed: true, html };
  }
  const info = await transporter().sendMail({
    from: `"Phoenix Websites AI" <${process.env.SMTP_USER}>`,
    to, subject, html, text, attachments
  });
  return { stubbed: false, messageId: info.messageId };
}

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function findingList(findings) {
  if (!findings.length) return '';
  return '<ul style="font-family: sans-serif; color: #333; line-height: 1.7; padding-left: 20px;">' +
    findings.map(f => `<li><strong>${esc(f.title)}</strong>${f.detail ? `<br><span style="color:#555;">${esc(f.detail)}</span>` : ''}</li>`).join('') +
    '</ul>';
}

async function sendReportEmail({ to, url, report, screenshot }) {
  const leaks = report.findings.filter(f => f.severity === 'money-leak');
  const shouldFix = report.findings.filter(f => f.severity === 'should-fix');
  const nice = report.findings.filter(f => f.severity === 'nice-to-have');
  const good = report.findings.filter(f => f.severity === 'good');
  const cats = Object.values(report.categories || {});
  const catRows = cats.map(c => `<tr><td style="padding: 6px 10px; font-family: sans-serif; color: #333;">${esc(c.label)}</td><td style="padding: 6px 10px; font-family: sans-serif; color: #333; text-align: right;">${c.score === null ? 'Not measured' : c.score + ' / 100'}</td></tr>`).join('');

  const html = `
  <div style="max-width: 640px; margin: 0 auto; font-family: sans-serif; color: #222;">
    <h1 style="font-size: 24px; margin-bottom: 4px;">Your website report for ${esc(new URL(url).hostname)}</h1>
    <p style="color: #555; line-height: 1.6;">You asked Phoenix Websites AI to check your site. Here is everything we found, in plain English, worst first.</p>
    <p style="font-size: 44px; font-weight: bold; margin: 16px 0 4px;">${report.score} <span style="font-size: 18px; color: #777;">/ 100</span></p>
    <p style="color: #555; margin-top: 0;">Your Website Score</p>
    ${screenshot ? '<p style="color:#555;">This is what your customers see on a phone:</p><img src="cid:homepage-shot" alt="Your homepage on a phone" style="width: 220px; border: 1px solid #ddd; border-radius: 8px;">' : ''}
    <h2 style="font-size: 18px; margin-top: 28px;">Where the score comes from</h2>
    <table style="border-collapse: collapse; width: 100%;">${catRows}</table>
    ${leaks.length ? `<h2 style="font-size: 18px; margin-top: 28px;">Fix these first, they are costing you customers</h2>${findingList(leaks)}` : ''}
    ${shouldFix.length ? `<h2 style="font-size: 18px; margin-top: 28px;">Worth fixing soon</h2>${findingList(shouldFix)}` : ''}
    ${nice.length ? `<h2 style="font-size: 18px; margin-top: 28px;">Small polish</h2>${findingList(nice)}` : ''}
    ${good.length ? `<h2 style="font-size: 18px; margin-top: 28px;">What is already working</h2>${findingList(good)}` : ''}
    <div style="background: #111; border-radius: 10px; padding: 20px; margin-top: 32px;">
      <h2 style="color: #fff; font-size: 18px; margin-top: 0;">What Phoenix would fix first</h2>
      <p style="color: #ddd; line-height: 1.6;">Start with the top of this list. Those are the leaks losing you calls and customers today, and they are the first things we tackle on every site we rebuild or repair.</p>
      <p><a href="${SITE_URL}" style="background: #FF4D00; color: #fff; padding: 12px 22px; border-radius: 999px; text-decoration: none; font-weight: bold; display: inline-block;">See how Phoenix can fix this</a></p>
    </div>
    ${footerHtml(to)}
  </div>`;

  const textLines = [
    `Your website report for ${new URL(url).hostname}`,
    `Website Score: ${report.score} / 100`,
    '',
    ...report.findings.filter(f => f.severity !== 'good').map(f => `- ${f.title}${f.detail ? ' ' + f.detail : ''}`),
    '',
    'What Phoenix would fix first: start with the top of this list, then see how Phoenix can fix it at https://phoenixwebsites.ai',
    footerText(to)
  ];

  const attachments = [];
  if (screenshot && screenshot.startsWith('data:image')) {
    const base64 = screenshot.split(',')[1];
    if (base64) attachments.push({ filename: 'your-homepage.png', content: Buffer.from(base64, 'base64'), cid: 'homepage-shot' });
  }

  return deliver({ to, subject: `Your website report: ${new URL(url).hostname} scored ${report.score} / 100`, html, text: textLines.join('\n'), attachments });
}

// The internal lead notification. Mirrors the main site's audit request
// notification (an email to the Phoenix inbox with the lead's details),
// so the checker lead lands in the Phoenix Mail flow the same way an
// audit request does and the email watch picks it up as a real lead.
const INTENT_LABELS = {
  'not-enough-customers': 'Not enough calls or customers',
  'looks-outdated': 'My site looks outdated',
  'just-curious': 'Just curious how it scores',
  'thinking-new-site': 'Thinking about a new website'
};

async function sendLeadNotification({ lead, report }) {
  const to = process.env.LEAD_NOTIFY_EMAIL || 'hello@phoenixwebsites.ai';
  const leaks = (lead.topLeaks || []).map((l, i) => `${i + 1}. ${l.title}`).join('\n');
  const text = [
    `Email: ${lead.email}`,
    `Website: ${lead.website}`,
    `Website Score: ${lead.score} / 100`,
    `Why they checked: ${lead.intent ? (INTENT_LABELS[lead.intent] || lead.intent) : '(no answer)'}`,
    `Top leaks:`,
    leaks || '(none)',
    `Marketing list: joined (disclosed at the form)`,
    `Checked at: ${new Date().toISOString()}`
  ].join('\n');
  const html = `<pre style="font-family: monospace; color: #222;">${esc(text)}</pre>`;
  return deliver({ to, subject: `NEW Website checker lead: ${lead.hostname || lead.website} scored ${lead.score}`, html, text });
}

module.exports = { sendReportEmail, sendLeadNotification, verifyEmailSig, unsubscribeUrl, canSend, CHECKER_INVITE_HTML, CHECKER_INVITE_TEXT, SUBJECT_WORD_NOTICE, AI_DISCLOSURE };
