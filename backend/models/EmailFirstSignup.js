const mongoose = require('mongoose');

/**
 * Email-first capture signups (Jan 1, 2027 funnel change): a visitor
 * leaves only an email address, on the homepage hero or the /audit
 * page, and immediately receives the offer email (free audit plus the
 * 5% welcome discount). This is a separate, parallel door from the
 * audit flow, whose field order is unchanged (email stays last there).
 *
 * One record per address: the first signup wins the createdAt date,
 * and a repeat signup just re-sends the offer email. The `source`
 * field ('home' or 'audit') is how the daily funnel loop counts these
 * signups separately from audit leads (AuditRequest records).
 */
const schema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  source: { type: String, enum: ['home', 'audit'], required: true },
  attribution: { utm_source: String, utm_medium: String, utm_campaign: String, utm_content: String },
  offerEmailStatus: { type: String, enum: ['pending', 'sent'], default: 'pending' }
}, { timestamps: true });
schema.index({ source: 1, createdAt: -1 });

module.exports = mongoose.model('EmailFirstSignup', schema);
