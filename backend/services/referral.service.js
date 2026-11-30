/**
 * Referral program service.
 *
 * Terms (set by Media Manager, Nov 29, 2026): a referrer earns $150 for
 * every referred client who signs and passes the trial into paid
 * billing, paid as account credit if the referrer is a client or cash if
 * they are not. The referred client gets $150 off their setup fee. One
 * reward per signed client, no self-referrals.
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
  const [referred, pending, earned] = await Promise.all([
    Referral.countDocuments({ referrerUserId }),
    Referral.countDocuments({ referrerUserId, status: 'pending' }),
    Referral.countDocuments({ referrerUserId, status: 'earned' })
  ]);
  return {
    referred,
    pending,
    earned,
    earnedTotalCents: earned * REWARD_CENTS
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

function displayName(user) {
  if (!user) return 'A Phoenix client';
  const name = `${user.firstName || ''} ${user.lastName || ''}`.trim();
  return name || user.email || 'A Phoenix client';
}

/**
 * Earns the reward for a referred client who just paid their first
 * subscription invoice after the trial. Called from the Stripe webhook
 * on invoice.payment_succeeded with amount_paid > 0. Idempotent: the
 * pending-only atomic flip means renewals and duplicate deliveries find
 * nothing to do. Returns the earned referral summary, or null when no
 * pending referral exists for this customer.
 */
async function earnReferralForCustomer({ stripeCustomerId, invoiceId }) {
  const User = require('../models/user');
  const Contract = require('../models/Contract');

  const referred = await User.findOne({ stripeCustomerId });
  if (!referred) return null;

  const pending = await Referral.findOne({
    referredUserId: String(referred._id),
    status: 'pending'
  });
  if (!pending) return null;

  const referrer = await User.findById(pending.referrerUserId);
  const referrerIsClient = referrer
    ? !!(await Contract.exists({
        userId: referrer._id,
        status: { $in: ['active', 'breached'] }
      }))
    : false;
  const payoutKind = referrerIsClient ? 'credit' : 'cash';

  // Flip first, atomically, so nothing downstream can double-pay.
  const flip = await Referral.updateOne(
    { _id: pending._id, status: 'pending' },
    {
      $set: {
        status: 'earned',
        earnedAt: new Date(),
        earnedInvoiceId: invoiceId || '',
        payoutKind
      }
    }
  );
  if (!flip || flip.modifiedCount === 0) return null;

  const rewardCents = pending.rewardCents || REWARD_CENTS;
  const rewardDollars = (rewardCents / 100).toFixed(0);
  let payoutCouponCode = '';

  if (payoutKind === 'credit' && referrer) {
    const credit = await Coupon.create({
      code: 'REFREWARD-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
      type: 'fixed',
      amount: rewardCents,
      appliesTo: 'both',
      usageLimit: 1,
      perCustomerLimit: 1,
      issuedToUserId: String(referrer._id),
      notes: `Referral reward credit for referring ${displayName(referred)}.`,
      createdBy: 'referral-reward'
    });
    pricingService.setDatabaseCoupon(credit.toObject ? credit.toObject() : credit);
    payoutCouponCode = credit.code;
    await Referral.updateOne({ _id: pending._id }, { $set: { payoutCouponCode } });

    try {
      await getTransporter().sendMail({
        from: `"Phoenix Websites AI" <${process.env.EMAIL_USER}>`,
        to: referrer.email,
        subject: 'NEW Your $150 referral reward is here',
        text: [
          `Hi ${referrer.firstName || 'there'},`,
          '',
          `Good news: ${displayName(referred)} just became a paying Phoenix Websites AI client, and you referred them.`,
          '',
          `Your $${rewardDollars} reward is ready as account credit. Use this code at checkout on your next order or add-on:`,
          '',
          payoutCouponCode,
          '',
          'It is bound to your account and good for one use. Thank you for sending good people our way.',
          '',
          'Phoenix Websites AI',
          'https://phoenixwebsites.ai'
        ].join('\n')
      });
    } catch (err) {
      console.error('Failed to email referral credit:', err);
    }
  }

  // Owner notice, on every earned reward (cash payouts need Carter).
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
        `Payout: ${payoutKind}${payoutCouponCode ? ` (credit code ${payoutCouponCode}, already emailed to the referrer)` : ''}`,
        payoutKind === 'cash' ? 'Action needed: the referrer is not a client, so this reward is paid in cash manually.' : 'No action needed: the credit was minted and emailed automatically.',
        '',
        `Referral record: ${pending._id}`,
        `Invoice: ${invoiceId || ''}`
      ].join('\n')
    });
  } catch (err) {
    console.error('Failed to email referral owner notice:', err);
  }

  return {
    referralId: String(pending._id),
    referrerEmail: referrer ? referrer.email : '',
    rewardCents,
    payoutKind,
    payoutCouponCode
  };
}

module.exports = {
  REWARD_CENTS,
  makeReferralCode,
  getOrMintReferralCoupon,
  getReferralStats,
  earnReferralForCustomer
};
