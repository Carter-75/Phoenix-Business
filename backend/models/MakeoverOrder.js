const mongoose = require('mongoose');

/**
 * A one-time Website Makeover purchase: an improvement pass over a
 * website the buyer already has. Flat $549, no subscription, no monthly
 * fee, no commitment. The site-wide promotion applies.
 *
 * Created when a signed-in customer starts the makeover checkout. The
 * priced snapshot is frozen on this record at creation, so what was
 * quoted is what was charged even if the promotion changes in between.
 * The Stripe webhook claims the order exactly once by transitioning
 * status from 'pending' to 'paid'; fulfillment (Carter reviews the
 * site and emails the improvement plan) is manual.
 */
const makeoverOrderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  customerEmail: { type: String, required: true, lowercase: true },
  customerName: { type: String },
  businessName: { type: String },
  website: { type: String, required: true },
  notes: { type: String },

  // Priced snapshot (same computation the public pricing endpoint shows)
  baseCents: { type: Number, required: true },
  promotionId: { type: String, default: 'default' },
  promotionName: { type: String },
  promotionDiscountPercent: { type: Number, default: 0 },
  promoDiscountCents: { type: Number, default: 0 },
  dueTodayCents: { type: Number, required: true },

  termsAcceptedAt: { type: Date },

  stripeSessionId: { type: String, index: true },

  status: {
    type: String,
    enum: ['pending', 'paid', 'failed'],
    default: 'pending',
    index: true
  },
  failureReason: { type: String },
  paidAt: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('MakeoverOrder', makeoverOrderSchema);
