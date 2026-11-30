/**
 * Referral program endpoints.
 *
 * GET /api/referrals/me
 * The signed-in account's personal referral code (minted on first call),
 * its referral stats, and its bank payout (Stripe Connect) status,
 * refreshed from Stripe so a finished onboarding shows at once and pays
 * any waiting rewards.
 *
 * POST /api/referrals/connect/onboard
 * Returns a Stripe-hosted onboarding URL where the account links its
 * bank for automatic referral payouts.
 */
const express = require('express');
const router = express.Router();
const referral = require('../services/referral.service');

function requireAuth(req, res) {
  if (!req.isAuthenticated || !req.isAuthenticated() || !req.user) {
    res.status(401).json({ success: false, error: 'Sign in required.' });
    return false;
  }
  return true;
}

router.get('/me', async (req, res) => {
  try {
    if (!requireAuth(req, res)) return;
    const coupon = await referral.getOrMintReferralCoupon(req.user);
    let connectStatus = 'not_started';
    try {
      connectStatus = await referral.refreshConnectStatus(req.user);
    } catch (err) {
      console.error('Failed to refresh referral payout status:', err);
      connectStatus = req.user.stripeConnectPayoutsEnabled ? 'active' : (req.user.stripeConnectAccountId ? 'pending' : 'not_started');
    }
    const stats = await referral.getReferralStats(req.user._id);
    res.json({
      success: true,
      code: coupon.code,
      rewardCents: referral.REWARD_CENTS,
      referredDiscountCents: referral.REWARD_CENTS,
      stats,
      connect: {
        status: connectStatus,
        payoutsEnabled: !!req.user.stripeConnectPayoutsEnabled
      }
    });
  } catch (err) {
    console.error('Failed to load referral info:', err);
    res.status(500).json({ success: false, error: 'Could not load referral info.' });
  }
});

router.post('/connect/onboard', async (req, res) => {
  try {
    if (!requireAuth(req, res)) return;
    const url = await referral.createOnboardingLink(req.user);
    res.json({ success: true, url });
  } catch (err) {
    console.error('Failed to start referral payout setup:', err);
    res.status(500).json({ success: false, error: 'Could not start payout setup. Please try again in a moment.' });
  }
});

module.exports = router;
