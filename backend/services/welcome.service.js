const crypto = require('crypto');
const nodemailer = require('nodemailer');
const Coupon = require('../models/Coupon');
const { SUBJECT_WORD_NOTICE } = require('./policy-notice');

/**
 * The welcome email: sent the first time an account accepts the
 * current terms at login (the re-check flow), including old accounts
 * accepting the updated terms. It carries a 5% off discount (99% with
 * floor bypass for the pipeline test accounts listed below) that is
 * unique to that account. Internally the discount is a coupon:
 * generated from the current time plus randomness, bound to the
 * account (issuedToUserId), usable once. The customer never sees or
 * enters that code (Carter, Dec 27, 2026): the email says the
 * discount is on their account, and checkout applies it
 * automatically while they are signed in (see findUnusedWelcomeCoupon
 * and its use in stripe.service). One welcome per account, ever,
 * guarded by user.welcomeEmailSentAt.
 */

function makeWelcomeCode() {
  const timePart = Date.now().toString(36).toUpperCase();
  const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `WELCOME-${timePart}-${randomPart}`;
}

/**
 * Pipeline test accounts (Carter, Dec 26, 2026): these emails mint a
 * 99% welcome code that bypasses the pricing floors, instead of the
 * normal 5%, so a full end-to-end order can run at near-zero cost to
 * prove the pipeline. The rule applies to any order from the account.
 * This list is the ONE place the special treatment lives: to end a
 * test, delete the entry. Every other account gets the standard 5%.
 */
const WELCOME_TEST_ACCOUNTS = [
  { email: 'mattjkrl@gmail.com', percent: 99 }
];

function welcomeOfferFor(user) {
  const email = String((user && user.email) || '').trim().toLowerCase();
  const test = WELCOME_TEST_ACCOUNTS.find(a => a.email === email);
  if (test) return { percent: test.percent, bypassFloors: true };
  return { percent: 5, bypassFloors: false };
}

let transporter = null;
function getTransporter() {
  if (!transporter) {
    // Mirrors the proven transport in routes/cron.js exactly (port
    // 465 with secure tied to the port). Do not improvise here: a
    // 587/no-secure variant silently failed every send in production.
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtppro.zoho.com',
      port: parseInt(process.env.SMTP_PORT || '465', 10),
      secure: parseInt(process.env.SMTP_PORT || '465', 10) === 465,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
    });
  }
  return transporter;
}

/**
 * Mint the code, stamp the account, and send the welcome email.
 * Ordering is deliberate and load-bearing:
 *  1. If a welcome coupon already exists for this account (an
 *     earlier attempt minted one but never finished), adopt it.
 *     Never mint a second one.
 *  2. Stamp the account (code + time) and save BEFORE sending, so a
 *     failed send can never retrigger a mint/send loop on the next
 *     session check.
 *  3. Send the email with the adopted or new code. A send failure
 *     is logged by the caller; the code stays valid on the account
 *     and shows in the account record either way.
 * Returns the account's welcome code, or null when already welcomed.
 */
async function mintAndSendWelcome(user) {
  if (!user || user.welcomeEmailSentAt) return null;
  const offer = welcomeOfferFor(user);
  let code = null;
  const existing = await Coupon.findOne({ issuedToUserId: String(user._id), createdBy: 'welcome' });
  if (existing) {
    code = existing.code;
  } else {
    code = makeWelcomeCode();
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        await Coupon.create({
          code,
          type: 'percentage',
          amount: offer.percent,
          bypassFloors: offer.bypassFloors,
          appliesTo: 'both',
          usageLimit: 1,
          perCustomerLimit: 1,
          issuedToUserId: String(user._id),
          startsAt: new Date(),
          notes: `Welcome code for ${user.email}`,
          createdBy: 'welcome'
        });
        break;
      } catch (e) {
        if (e && e.code === 11000 && attempt < 4) { code = makeWelcomeCode(); continue; }
        throw e;
      }
    }
  }
  user.welcomeCouponCode = code;
  user.welcomeEmailSentAt = new Date();
  await user.save();
  const base = process.env.PROD_FRONTEND_URL || 'https://phoenixwebsites.ai';
  const text = [
    `Hi ${user.firstName || 'there'}, welcome to Phoenix Websites AI.`,
    `Your account is all set under the current terms. As a welcome, ${offer.percent}% off is attached to your account, good for one checkout when you build your site at ${base}/services.`,
    `There is no code to enter or keep track of. The discount is tied to your account and applies automatically at checkout while you are signed in as ${user.email}.`,
    `You will also get occasional group buy and event announcement emails (a few times a year at most). To stop those, reply with UNSUBSCRIBE or use the unsubscribe link in any announcement.`,
    SUBJECT_WORD_NOTICE
  ].join('\n');
  const html = `<div style="font-family:Arial,sans-serif;color:#2b2118;line-height:1.55">${text.split('\n').map(l => l.trim() === '' ? '' : `<p style="margin:0 0 10px">${l}</p>`).join('')}</div>`;
  await getTransporter().sendMail({
    from: `"Phoenix Websites AI" <${process.env.EMAIL_USER}>`,
    to: user.email,
    subject: `Welcome to Phoenix Websites AI: your ${offer.percent}% discount is on your account`,
    text,
    html
  });
  return code;
}

/**
 * The account's welcome coupon when it exists and has not been spent
 * yet, or null. "Unspent" means the coupon itself is still valid
 * (enabled, inside its window, usage limit not reached) and the
 * account has not already redeemed it. Checkout auto-apply and the
 * welcome-offer endpoint both read through here so the rule lives in
 * exactly one place.
 */
async function findUnusedWelcomeCoupon(user) {
  if (!user) return null;
  const coupon = await Coupon.findOne({ issuedToUserId: String(user._id), createdBy: 'welcome', enabled: true });
  if (!coupon) return null;
  if (!coupon.isValidNow().valid) return null;
  if ((user.usedDiscountCodes || []).includes(coupon.code)) return null;
  return coupon;
}

module.exports = { makeWelcomeCode, mintAndSendWelcome, welcomeOfferFor, findUnusedWelcomeCoupon, WELCOME_TEST_ACCOUNTS };
