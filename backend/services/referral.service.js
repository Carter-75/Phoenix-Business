/**
 * Referral program service.
 *
 * Terms (set by Media Manager, Nov 29, 2026; payout form changed by
 * Carter the same day): a referrer earns $150 for every referred client
 * who signs and passes the trial into paid billing. The referred client
 * gets $150 off their setup fee. One reward per signed client, no
 * self-referrals.
 *
 * Payouts are fully automatic real money: the reward is a Stripe
 * Connect transfer to the referrer's connected account, which pays out
 * to their linked bank. Funding order: the Stripe balance first, then a
 * top-up from the linked bank account. Payout failures notify Carter
 * immediately with the failure and the fix.
 *
 * Mechanics: each account owns one referral Coupon (fixed $150 off
 * setup, ownerUserId = the referrer). Redemption rides the normal coupon
 * path; attribution and the reward live in the Referral model and are
 * driven from the Stripe webhook (see stripe.service).
 */
const crypto = require('crypto');
const Coupon = require('../models/Coupon');
const Referral = require('../models/Referral');
const pricingService = require('./pricing.service');

const REWARD_CENTS = 15000;
const MAX_PAYOUT_ATTEMPTS = 5;
const SITE_BASE = 'https://phoenixwebsites.ai';

let stripeClient = null;
function getStripe() {
  if (!stripeClient) {
    stripeClient = require('stripe')(process.env.STRIPE_SECRET_KEY);
  }
  return stripeClient;
}

function makeReferralCode() {
  return 'REF-' + crypto.randomBytes(4).toString('hex').toUpperCase();
}

/**
 * Returns the account's referral coupon, minting it on first request
 * (the welcome code pattern: adopt an existing code, never re-mint).
 */
async function getOrMintReferralCoupon(user) {
  if (user.referralCouponCode) {
    const existing = await Coupon.findOne({ code: user.referralCouponCode });
    if (existing) return existing;
  }

  let coupon = null;
  for (let attempt = 0; attempt < 5 && !coupon; attempt++) {
    try {
      coupon = await Coupon.create({
        code: makeReferralCode(),
        type: 'fixed',
        amount: REWARD_CENTS,
        appliesTo: 'setup',
        // The $150 must stay a full $150 even during a 45% sale, when
        // the pricing floor would otherwise absorb most of it.
        bypassFloors: true,
        usageLimit: 0,
        perCustomerLimit: 1,
        ownerUserId: String(user._id),
        notes: 'Personal referral code: $150 off setup for the referred client, $150 reward to the owner when the client passes the trial into paid billing.',
        createdBy: 'referral'
      });
    } catch (err) {
      if (err && err.code === 11000) continue; // code collision, retry
      throw err;
    }
  }
  if (!coupon) throw new Error('Could not mint a referral code');

  pricingService.setDatabaseCoupon(coupon.toObject ? coupon.toObject() : coupon);

  user.referralCouponCode = coupon.code;
  await user.save();
  return coupon;
}

/** Referral counts for one referrer, for the dashboard card. */
async function getReferralStats(userId) {
  const referrerUserId = String(userId);
  const [referred, pending, earned, waitingPayout] = await Promise.all([
    Referral.countDocuments({ referrerUserId }),
    Referral.countDocuments({ referrerUserId, status: 'pending' }),
    Referral.countDocuments({ referrerUserId, status: 'earned' }),
    Referral.find({ referrerUserId, status: 'earned', payoutStatus: { $ne: 'paid' } })
      .select('rewardCents')
      .lean()
  ]);
  return {
    referred,
    pending,
    earned,
    earnedTotalCents: earned * REWARD_CENTS,
    pendingPayoutCents: (waitingPayout || []).reduce((sum, r) => sum + (r.rewardCents || REWARD_CENTS), 0)
  };
}

let transporter = null;
function getTransporter() {
  if (!transporter) {
    // Mirrors the proven transport in welcome.service exactly (port 465
    // with secure tied to the port).
    const nodemailer = require('nodemailer');
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtppro.zoho.com',
      port: parseInt(process.env.SMTP_PORT || '465', 10),
      secure: parseInt(process.env.SMTP_PORT || '465', 10) === 465,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
    });
  }
  return transporter;
}

// Mirrors sendAdminSMS in stripe.service (email-to-SMS gateway), kept
// here so this service has no circular import with stripe.service.
async function sendAdminSMS(message) {
  try {
    const phone = process.env.ADMIN_PHONE_NUMBER;
    const gateway = process.env.ADMIN_SMS_GATEWAY;
    if (!phone || !gateway) return;
    await getTransporter().sendMail({
      from: `"Phnx" <${process.env.EMAIL_USER}>`,
      to: `${phone}@${gateway}`,
      subject: 'update',
      text: message
    });
  } catch (err) {
    console.error('[SMS] Failed to send referral SMS:', err.message);
  }
}

function displayName(user) {
  if (!user) return 'A Phoenix client';
  const name = `${user.firstName || ''} ${user.lastName || ''}`.trim();
  return name || user.email || 'A Phoenix client';
}

async function sendReferrerEmail(user, subject, lines) {
  if (!user || !user.email) return;
  try {
    await getTransporter().sendMail({
      from: `"Phoenix Websites AI" <${process.env.EMAIL_USER}>`,
      to: user.email,
      subject,
      text: lines.join('\n')
    });
  } catch (err) {
    console.error('Failed to email referrer:', err);
  }
}

// ---------------------------------------------------------------------
// Stripe Connect: the referrer's bank link
// ---------------------------------------------------------------------

/** Creates the referrer's Connect Express account if they have none. */
async function getOrCreateConnectAccount(user) {
  if (user.stripeConnectAccountId) return user.stripeConnectAccountId;
  const account = await getStripe().accounts.create({
    type: 'express',
    country: 'US',
    email: user.email,
    capabilities: { transfers: { requested: true } },
    business_type: 'individual',
    metadata: { phoenixUserId: String(user._id) }
  });
  user.stripeConnectAccountId = account.id;
  await user.save();
  return account.id;
}

/** A Stripe-hosted onboarding link for the referrer to link a bank. */
async function createOnboardingLink(user) {
  const accountId = await getOrCreateConnectAccount(user);
  const link = await getStripe().accountLinks.create({
    account: accountId,
    refresh_url: `${SITE_BASE}/dashboard?referrals=refresh`,
    return_url: `${SITE_BASE}/dashboard?referrals=connected`,
    type: 'account_onboarding'
  });
  return link.url;
}

/**
 * Refreshes the user's Connect status from Stripe. When payouts flip
 * to enabled, any waiting rewards for this referrer are paid at once.
 * Returns 'not_started', 'pending', or 'active'.
 */
async function refreshConnectStatus(user) {
  if (!user.stripeConnectAccountId) return 'not_started';
  const account = await getStripe().accounts.retrieve(user.stripeConnectAccountId);
  const wasEnabled = !!user.stripeConnectPayoutsEnabled;
  user.stripeConnectPayoutsEnabled = !!account.payouts_enabled;
  user.stripeConnectDetailsSubmitted = !!account.details_submitted;
  await user.save();
  if (!wasEnabled && user.stripeConnectPayoutsEnabled) {
    await payWaitingReferralsForUser(user);
  }
  return user.stripeConnectPayoutsEnabled ? 'active' : 'pending';
}

// ---------------------------------------------------------------------
// Payouts
// ---------------------------------------------------------------------

function isInsufficientFunds(err) {
  return !!err && (err.code === 'insufficient_funds' || /insufficient/i.test(err.message || ''));
}

function fixHintFor(err) {
  const msg = (err && err.message) || '';
  if (/top-?up/i.test(msg)) {
    return 'Stripe would not top up from the linked bank account. In the Stripe dashboard, check the platform bank account and that top-ups are enabled, then the daily payout sweep retries on its own.';
  }
  if (err && (err.code === 'account_invalid' || /account/i.test(msg) && /invalid|closed|restricted/i.test(msg))) {
    return 'The referrer payout account has a problem. Ask the referrer to redo their bank setup from their dashboard (Refer a Business card), or check the connected account in the Stripe dashboard under Connect.';
  }
  if (/connect/i.test(msg) && /activat|not enabled|complete/i.test(msg)) {
    return 'Stripe Connect is not fully activated on the platform account. In the Stripe dashboard, open Connect settings and finish the platform activation, then the daily payout sweep retries on its own.';
  }
  return 'The daily payout sweep keeps retrying automatically (up to the attempt cap). If it keeps failing, open this referral record and the connected account in the Stripe dashboard to see the current restriction.';
}

async function sendFailureNotice(referral, referrer, err) {
  const rewardDollars = ((referral.rewardCents || REWARD_CENTS) / 100).toFixed(0);
  const what = (err && err.message) || 'Unknown Stripe error';
  const fix = fixHintFor(err);
  try {
    await getTransporter().sendMail({
      from: `"Phoenix Websites AI" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,
      subject: `NEW Referral payout FAILED - $${rewardDollars} to ${displayName(referrer)}`,
      text: [
        'A referral payout failed and needs your direction.',
        '',
        `Referrer: ${displayName(referrer)} (${referrer ? referrer.email : 'unknown account'})`,
        `Amount: $${rewardDollars}`,
        `Referral record: ${referral._id}`,
        '',
        `What failed: ${what}`,
        '',
        `How to take care of it: ${fix}`
      ].join('\n')
    });
  } catch (mailErr) {
    console.error('Failed to email referral failure notice:', mailErr);
  }
  await sendAdminSMS(`Referral payout FAILED: $${rewardDollars} to ${referrer ? referrer.email : 'a referrer'}. Check your email for what failed and the fix.`);
}

/**
 * Moves one earned referral toward paid. States: awaiting_onboarding
 * (referrer has no working bank link yet), pending_funding (balance was
 * short, a top-up is landing), paid, failed (Carter notified at once).
 * Emails the referrer only when the state changes. Never throws.
 */
async function attemptPayout(referral) {
  const User = require('../models/user');
  const referrer = await User.findById(referral.referrerUserId);
  const prevStatus = referral.payoutStatus || '';
  referral.payoutAttempts = (referral.payoutAttempts || 0) + 1;

  if (!referrer) {
    referral.payoutStatus = 'failed';
    referral.payoutFailure = 'Referrer account no longer exists';
    await referral.save();
    await sendFailureNotice(referral, null, new Error('Referrer account no longer exists'));
    return { state: 'failed' };
  }

  // Make sure the bank link state is current before deciding.
  if (referrer.stripeConnectAccountId && !referrer.stripeConnectPayoutsEnabled) {
    try { await refreshConnectStatus(referrer); } catch (e) { /* keep stored state */ }
  }

  if (!referrer.stripeConnectAccountId || !referrer.stripeConnectPayoutsEnabled) {
    referral.payoutStatus = 'awaiting_onboarding';
    await referral.save();
    if (prevStatus !== 'awaiting_onboarding') {
      await sendReferrerEmail(referrer, 'NEW Your $150 referral reward is waiting: link your bank', [
        `Hi ${referrer.firstName || 'there'},`,
        '',
        'Good news: a client you referred just became a paying Phoenix Websites AI client, and you earned $150.',
        '',
        'To receive it, link your bank account once from your dashboard. Open the Refer a Business card and tap Set Up Bank Payouts; Stripe handles the bank details securely, and the money is sent automatically as soon as the link is done.',
        '',
        `${SITE_BASE}/dashboard`,
        '',
        'Phoenix Websites AI'
      ]);
    }
    return { state: 'awaiting_onboarding' };
  }

  const amount = referral.rewardCents || REWARD_CENTS;
  try {
    const transfer = await getStripe().transfers.create({
      amount,
      currency: 'usd',
      destination: referrer.stripeConnectAccountId,
      transfer_group: `referral-${referral._id}`,
      metadata: { referralId: String(referral._id), kind: 'referral_reward' },
      description: 'Phoenix Websites AI referral reward'
    }, { idempotencyKey: `referral-payout-${referral._id}` });

    referral.payoutStatus = 'paid';
    referral.transferId = transfer.id;
    referral.paidAt = new Date();
    referral.payoutFailure = '';
    await referral.save();
    if (prevStatus !== 'paid') {
      await sendReferrerEmail(referrer, 'NEW Your $150 referral reward is on its way', [
        `Hi ${referrer.firstName || 'there'},`,
        '',
        'Your $150 referral reward was just sent to your linked bank account. Stripe pays it out on its standard schedule, so expect it within a few business days depending on your bank.',
        '',
        'Thank you for sending good people our way.',
        '',
        'Phoenix Websites AI',
        SITE_BASE
      ]);
    }
    return { state: 'paid', transferId: transfer.id };
  } catch (err) {
    if (isInsufficientFunds(err) && prevStatus !== 'pending_funding') {
      // Funding order: balance first, then the linked bank account via
      // a top-up. The payout completes when the top-up lands and the
      // daily sweep retries the transfer.
      try {
        const topup = await getStripe().topups.create({
          amount,
          currency: 'usd',
          description: 'Referral payout funding',
          statement_descriptor: 'Phoenix referral',
          metadata: { referralId: String(referral._id) }
        }, { idempotencyKey: `referral-topup-${referral._id}` });
        referral.payoutStatus = 'pending_funding';
        referral.topupId = topup.id;
        await referral.save();
        if (prevStatus !== 'pending_funding') {
          await sendReferrerEmail(referrer, 'NEW Your $150 referral reward is processing', [
            `Hi ${referrer.firstName || 'there'},`,
            '',
            'Your $150 referral reward is processing and will be sent to your linked bank account automatically within a few business days. Nothing else is needed from you.',
            '',
            'Phoenix Websites AI',
            SITE_BASE
          ]);
        }
        return { state: 'pending_funding', topupId: topup.id };
      } catch (topupErr) {
        referral.payoutStatus = 'failed';
        referral.payoutFailure = topupErr.message || 'Top-up failed';
        await referral.save();
        await sendFailureNotice(referral, referrer, topupErr);
        return { state: 'failed' };
      }
    }
    if (isInsufficientFunds(err)) {
      // Already pending_funding: the top-up is still landing. Stay
      // quiet and let the sweep retry.
      await referral.save();
      return { state: 'pending_funding' };
    }
    referral.payoutStatus = 'failed';
    referral.payoutFailure = (err && err.message) || 'Transfer failed';
    await referral.save();
    await sendFailureNotice(referral, referrer, err);
    return { state: 'failed' };
  }
}

/** Pays every waiting earned referral for one referrer. */
async function payWaitingReferralsForUser(user) {
  const waiting = await Referral.find({
    referrerUserId: String(user._id),
    status: 'earned',
    payoutStatus: { $in: ['awaiting_onboarding', 'pending_funding', 'failed'] }
  });
  const results = [];
  for (const referral of waiting) {
    results.push({ referralId: String(referral._id), ...(await attemptPayout(referral)) });
  }
  return results;
}

/**
 * Daily sweep: retries every earned-but-unpaid referral under the
 * attempt cap, refreshing bank link states along the way. Run by
 * GET /api/cron/referral-payouts.
 */
async function sweepPendingPayouts() {
  const waiting = await Referral.find({
    status: 'earned',
    payoutStatus: { $in: ['awaiting_onboarding', 'pending_funding', 'failed'] },
    payoutAttempts: { $lt: MAX_PAYOUT_ATTEMPTS }
  });
  const summary = { checked: waiting.length, paid: 0, awaiting_onboarding: 0, pending_funding: 0, failed: 0 };
  for (const referral of waiting) {
    const result = await attemptPayout(referral);
    if (result.state === 'paid') summary.paid++;
    else if (result.state === 'awaiting_onboarding') summary.awaiting_onboarding++;
    else if (result.state === 'pending_funding') summary.pending_funding++;
    else summary.failed++;
  }
  return summary;
}

// ---------------------------------------------------------------------
// Earning
// ---------------------------------------------------------------------

/**
 * Earns the reward for a referred client who just paid their first
 * subscription invoice after the trial, and immediately tries to pay
 * it. Called from the Stripe webhook on invoice.payment_succeeded with
 * amount_paid > 0. Idempotent: the pending-only atomic flip means
 * renewals and duplicate deliveries find nothing to do. Returns the
 * earned summary, or null when no pending referral exists.
 */
async function earnReferralForCustomer({ stripeCustomerId, invoiceId }) {
  const User = require('../models/user');

  const referred = await User.findOne({ stripeCustomerId });
  if (!referred) return null;

  const pending = await Referral.findOne({
    referredUserId: String(referred._id),
    status: 'pending'
  });
  if (!pending) return null;

  const flip = await Referral.updateOne(
    { _id: pending._id, status: 'pending' },
    {
      $set: {
        status: 'earned',
        earnedAt: new Date(),
        earnedInvoiceId: invoiceId || '',
        payoutKind: 'connect',
        payoutStatus: ''
      }
    }
  );
  if (!flip || flip.modifiedCount === 0) return null;

  const earned = await Referral.findById(pending._id);
  const payout = await attemptPayout(earned);

  const referrer = await User.findById(pending.referrerUserId);
  const rewardDollars = ((earned.rewardCents || REWARD_CENTS) / 100).toFixed(0);
  const stateLine = {
    paid: 'Payout state: paid automatically to the referrer bank account.',
    awaiting_onboarding: 'Payout state: waiting, the referrer has not linked a bank account yet. They were emailed the setup link, and paying completes on its own once they link it.',
    pending_funding: 'Payout state: the Stripe balance was short, so a top-up from the linked bank account is funding it. The daily sweep completes the payout when it lands.',
    failed: 'Payout state: FAILED. A separate failure notice with the details and the fix was just sent.'
  }[payout.state] || `Payout state: ${payout.state}`;

  try {
    await getTransporter().sendMail({
      from: `"Phoenix Websites AI" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,
      subject: `NEW Referral reward earned - ${displayName(referrer)}`,
      text: [
        'A referral reward was just earned.',
        '',
        `Referrer: ${displayName(referrer)} (${referrer ? referrer.email : 'unknown account'})`,
        `Referred client: ${displayName(referred)} (${referred.email})`,
        `Reward: $${rewardDollars}`,
        stateLine,
        '',
        `Referral record: ${earned._id}`,
        `Invoice: ${invoiceId || ''}`
      ].join('\n')
    });
  } catch (err) {
    console.error('Failed to email referral owner notice:', err);
  }

  return {
    referralId: String(earned._id),
    referrerEmail: referrer ? referrer.email : '',
    rewardCents: earned.rewardCents || REWARD_CENTS,
    payoutKind: 'connect',
    payoutStatus: payout.state
  };
}

module.exports = {
  REWARD_CENTS,
  MAX_PAYOUT_ATTEMPTS,
  makeReferralCode,
  getOrMintReferralCoupon,
  getReferralStats,
  getOrCreateConnectAccount,
  createOnboardingLink,
  refreshConnectStatus,
  attemptPayout,
  payWaitingReferralsForUser,
  sweepPendingPayouts,
  earnReferralForCustomer
};
