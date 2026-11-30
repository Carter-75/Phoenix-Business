const mongoose = require('mongoose');

// One referral: a referred account's first signed order, attributed to
// the referrer whose personal code was redeemed at checkout. Created
// pending at checkout completion; flips to earned when the referred
// client passes the trial into paid billing (first paid subscription
// invoice). Unique on referredUserId: one reward per signed client.
const referralSchema = new mongoose.Schema({
  referrerUserId: { type: String, required: true, index: true },
  referredUserId: { type: String, required: true, unique: true },
  code: { type: String, required: true, uppercase: true },
  contractId: { type: String, default: '' },
  orderSnapshotId: { type: String, default: '' },
  status: {
    type: String,
    enum: ['pending', 'earned'],
    default: 'pending',
    index: true
  },
  // Set when the reward is earned. Payouts are automatic real money by
  // Stripe Connect transfer to the referrer's linked bank, so the kind
  // is 'connect'. payoutStatus tracks the money: awaiting_onboarding
  // (no bank link yet), pending_funding (balance short, top-up landing),
  // paid, failed (Carter notified immediately with the fix).
  payoutKind: { type: String, enum: ['', 'connect'], default: '' },
  payoutStatus: {
    type: String,
    enum: ['', 'awaiting_onboarding', 'pending_funding', 'paid', 'failed'],
    default: ''
  },
  payoutCouponCode: { type: String, default: '' },
  transferId: { type: String, default: '' },
  topupId: { type: String, default: '' },
  payoutFailure: { type: String, default: '' },
  payoutAttempts: { type: Number, default: 0 },
  paidAt: { type: Date },
  rewardCents: { type: Number, default: 15000 },
  earnedAt: { type: Date },
  earnedInvoiceId: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Referral', referralSchema);
