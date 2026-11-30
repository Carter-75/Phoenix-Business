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

module.exports = {
  REWARD_CENTS,
  makeReferralCode,
  getOrMintReferralCoupon,
  getReferralStats
};
