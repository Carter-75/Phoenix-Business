/**
 * Referral program endpoints.
 *
 * GET /api/referrals/me
 * The signed-in account's personal referral code (minted on first call)
 * plus its referral stats, for the dashboard referral card.
 */
const express = require('express');
const router = express.Router();
const referral = require('../services/referral.service');

router.get('/me', async (req, res) => {
  try {
    if (!req.isAuthenticated || !req.isAuthenticated() || !req.user) {
      return res.status(401).json({ success: false, error: 'Sign in required.' });
    }
    const coupon = await referral.getOrMintReferralCoupon(req.user);
    const stats = await referral.getReferralStats(req.user._id);
    res.json({
      success: true,
      code: coupon.code,
      rewardCents: referral.REWARD_CENTS,
      referredDiscountCents: referral.REWARD_CENTS,
      stats
    });
  } catch (err) {
    console.error('Failed to load referral info:', err);
    res.status(500).json({ success: false, error: 'Could not load referral info.' });
  }
});

module.exports = router;
