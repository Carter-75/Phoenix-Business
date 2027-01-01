const nodemailer = require('nodemailer');
const { welcomeOfferFor } = require('./welcome.service');
const { subjectWordNoticeText } = require('./policy-notice');

/**
 * Email-first capture (Jan 1, 2027): the offer email a visitor gets
 * the moment they drop an email address in the capture block on the
 * homepage hero or the /audit page.
 *
 * Truthfulness rules baked into the copy:
 *  - The percent comes from welcomeOfferFor, the same function the
 *    welcome email and checkout use. For every public address that is
 *    the standard 5% (the 99% pipeline test account is the only
 *    exception, and it resolves here too, so the copy always matches
 *    what that account would actually get).
 *  - The discount is NOT attached by this signup. It attaches
 *    automatically when the person creates their account with this
 *    email address (mintAndSendWelcome in welcome.service.js), and
 *    the copy says exactly that. No code is promised or shown,
 *    because customers never see or enter one.
 *  - No prices anywhere in the email.
 */

let transporter = null;
function getTransporter() {
  if (!transporter) {
    // Mirrors the proven transport in welcome.service.js exactly
    // (Zoho, port 465 with secure tied to the port).
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtppro.zoho.com',
      port: parseInt(process.env.SMTP_PORT || '465', 10),
      secure: parseInt(process.env.SMTP_PORT || '465', 10) === 465,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
    });
  }
  return transporter;
}

function buildOfferEmail(email) {
  const { percent } = welcomeOfferFor({ email });
  const base = process.env.PROD_FRONTEND_URL || 'https://phoenixwebsites.ai';
  const subject = `Your free website audit and your ${percent}% off at Phoenix Websites AI`;
  const text = [
    'Hi there,',
    '',
    'Thanks for signing up. Here is what you just unlocked, and the two ways to use it.',
    '',
    `YOUR ${percent}% OFF`,
    `Every new Phoenix Websites AI account gets a ${percent}% welcome discount. It attaches to your account automatically when you create your free account at ${base} with this email address (${email}), and it applies at checkout on its own. There is no code to enter or keep track of.`,
    '',
    'PATH 1: YOU ALREADY HAVE A WEBSITE',
    `Run your free website audit now: ${base}/audit`,
    'Paste your website address and in about 30 seconds you get one honest score, the biggest problems costing you customers, and the full report by email. Free, and no purchase required.',
    '',
    'PATH 2: YOU DO NOT HAVE A WEBSITE YET',
    'That is exactly where we start. A finished, custom website for your business, built for you, without you touching a builder or a template.',
    `See how it works and what the packages include: ${base}/services`,
    `When you are ready, create your free account with this email address and your ${percent}% welcome discount is already attached.`,
    '',
    'Questions first? Just reply to this email.',
    '',
    'You will also get occasional tips and offers from Phoenix Websites AI, a few times a year at most. To stop those, reply with UNSUBSCRIBE.',
    subjectWordNoticeText('NEW')
  ].join('\n');
  const html = `<div style="font-family:Arial,sans-serif;color:#2b2118;line-height:1.55">${text.split('\n').map(l => l.trim() === '' ? '' : `<p style="margin:0 0 10px">${l}</p>`).join('')}</div>`;
  return { subject, text, html };
}

async function sendOfferEmail(email) {
  const { subject, text, html } = buildOfferEmail(email);
  await getTransporter().sendMail({
    from: `"Phoenix Websites AI" <${process.env.EMAIL_USER}>`,
    to: email,
    subject,
    text,
    html
  });
}

/**
 * Handler factory, dependencies injected like capture.service, so
 * tests run with no database and no SMTP. Wiring lives in
 * routes/leads.js.
 *
 * Flow: validate, save (first signup wins the date; a repeat signup
 * re-sends the offer email), subscribe to the marketing list
 * fail-soft, send the offer email, notify the owner fail-soft. If the
 * offer email itself fails, the record stays 'pending' and the
 * visitor gets an honest error so a retry re-sends it.
 */
function createEmailFirstHandler({ Signup, subscribe, sendOffer, notifyOwner }) {
  return async (req, res) => {
    const body = req.body || {};
    if (body.email != null && typeof body.email !== 'string') {
      return res.status(400).json({ error: 'Invalid form fields.' });
    }
    const email = String(body.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }
    const source = body.source === 'audit' ? 'audit' : 'home';
    const attribution = {};
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) {
      const value = body.attribution && body.attribution[key];
      if (typeof value === 'string' && /^[a-zA-Z0-9_.-]{1,100}$/.test(value)) attribution[key] = value;
    }
    let record;
    let returning = false;
    try {
      record = await Signup.findOne({ email });
      if (record) {
        returning = true;
      } else {
        record = await Signup.create({ email, source, attribution });
      }
    } catch { return res.status(503).json({ error: 'Your email was not saved. Please try again.' }); }
    if (subscribe) {
      try { await subscribe(email); } catch { /* The subscribe service logs its own failures. */ }
    }
    try {
      await sendOffer(email);
    } catch {
      return res.status(503).json({ error: 'Your email was saved, but the offer email could not be sent. Please try again.' });
    }
    try { await Signup.updateOne({ _id: record._id }, { $set: { offerEmailStatus: 'sent' } }); } catch { /* Status is bookkeeping; the email already went out. */ }
    if (notifyOwner) {
      try { await notifyOwner({ email, source, returning }); } catch { /* A saved signup remains countable if SMTP hiccups. */ }
    }
    return res.status(returning ? 200 : 201).json({ status: 'saved', message: 'Your offer email is on its way.' });
  };
}

module.exports = { buildOfferEmail, sendOfferEmail, createEmailFirstHandler };
