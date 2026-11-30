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
  // Set when the reward is earned: 'credit' (a bound one-time coupon was
  // minted for a client referrer) or 'cash' (Carter pays a non-client
  // referrer manually, from the owner notice).
  payoutKind: { type: String, enum: ['', 'credit', 'cash'], default: '' },
  payoutCouponCode: { type: String, default: '' },
  rewardCents: { type: Number, default: 15000 },
  earnedAt: { type: Date },
  earnedInvoiceId: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Referral', referralSchema);
