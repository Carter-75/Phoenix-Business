// Checker models, bound to the dedicated checker connection (see
// db.js). Schemas are the checker's own, unchanged from its standalone
// app, so the moved engine reads and writes the existing collections
// (checks, leads, subscribers in the website-checker database) exactly
// as before.
const mongoose = require('mongoose');
const { getConnection } = require('./db');

const conn = getConnection();

// One website check run. The teaser fields (score, topLeaks, screenshot)
// are the only result data the public API ever returns; the full findings
// live in `report` and leave the server only inside the emailed report.
const CheckSchema = new mongoose.Schema({
  url: { type: String, required: true },
  normalizedUrl: { type: String, required: true, index: true },
  hostname: { type: String, required: true, index: true },
  status: { type: String, enum: ['queued', 'running', 'done', 'failed'], default: 'queued', index: true },
  error: { type: String, default: null },
  cached: { type: Boolean, default: false },
  score: { type: Number, default: null },
  categories: { type: Object, default: null },
  topLeaks: { type: Array, default: [] },
  screenshot: { type: String, default: null },
  report: { type: Object, default: null },
  requesterIp: { type: String, default: null },
  // Why the visitor said they ran the check, from the one-tap question
  // on the wait screen (Dec 27, 2026). One of the fixed keys in
  // routes/checks.js, or null when they never answered.
  intent: { type: String, default: null },
  startedAt: { type: Date, default: null },
  completedAt: { type: Date, default: null }
}, { timestamps: true });

// A person who asked for the full report. Mirrors the shape of an audit
// request lead on the main Phoenix site so the email watch reads it the
// same way.
const LeadSchema = new mongoose.Schema({
  email: { type: String, required: true, lowercase: true, trim: true, index: true },
  website: { type: String, required: true },
  hostname: { type: String, default: null },
  score: { type: Number, default: null },
  topLeaks: { type: Array, default: [] },
  checkId: { type: mongoose.Schema.Types.ObjectId, ref: 'Check', default: null },
  intent: { type: String, default: null },
  source: { type: String, default: 'website-checker' },
  marketingOptIn: { type: Boolean, default: true },
  reportSentAt: { type: Date, default: null },
  reportStubbed: { type: Boolean, default: false },
  lastReportEmailHtml: { type: String, default: null },
  notifiedAt: { type: Date, default: null }
}, { timestamps: true });

// The marketing list for the checker. Same shape and semantics as the
// Phoenix Mail unsubscribe store: an address on this list with status
// 'unsubscribed' is never sent marketing again, and the signed
// unsubscribe link in every email flips it here.
const SubscriberSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  status: { type: String, enum: ['subscribed', 'unsubscribed'], default: 'subscribed', index: true },
  source: { type: String, default: 'website-checker' },
  firstWebsite: { type: String, default: null },
  unsubscribedAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = {
  Check: conn.models.Check || conn.model('Check', CheckSchema),
  Lead: conn.models.Lead || conn.model('Lead', LeadSchema),
  Subscriber: conn.models.Subscriber || conn.model('Subscriber', SubscriberSchema)
};
