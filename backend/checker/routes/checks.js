const express = require('express');
const mongoose = require('mongoose');
const { rateLimit } = require('express-rate-limit');
const { validatePublicUrl } = require('../services/ssrf.service');
const checker = require('../services/checker.service');
const mail = require('../services/mail.service');
const { Check, Lead, Subscriber } = require('../models');

const router = express.Router();

const startLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many checks from here in the last hour. Give it a little while and try again.' }
});

const reportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many report requests. Give it a few minutes and try again.' }
});

const intentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many answers. Give it a few minutes and try again.' }
});

// The wait-screen question's fixed answers (Dec 27, 2026). Anything
// outside this set is rejected, so the stored value is always one of
// the four the page offered.
const INTENT_KEYS = ['not-enough-customers', 'looks-outdated', 'just-curious', 'thinking-new-site'];

// POST /api/checks { url } -> { id, status }
router.post('/', startLimiter, async (req, res) => {
  let parsed;
  try {
    parsed = await validatePublicUrl(req.body && req.body.url);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
  try {
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentForDomain = await Check.countDocuments({ hostname: parsed.hostname.toLowerCase(), createdAt: { $gte: hourAgo } });
    if (recentForDomain >= 5) {
      return res.status(429).json({ error: 'That site has been checked a lot in the last hour. Give it a little while and try again.' });
    }
    const check = await checker.startCheck(parsed, req.ip);
    return res.status(202).json({ id: String(check._id), status: check.status });
  } catch (err) {
    console.error('[checks] start failed:', err.message);
    return res.status(503).json({ error: 'The checker is having trouble right now. Try again in a few minutes.' });
  }
});

// GET /api/checks/:id -> teaser only. The full findings never leave the
// server in an API response; they exist only inside the emailed report.
router.get('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'That check was not found.' });
  try {
    const check = await checker.getCheck(req.params.id);
    if (!check) return res.status(404).json({ error: 'That check was not found.' });
    if (check.status === 'failed') return res.json({ status: 'failed', error: check.error });
    if (check.status !== 'done') return res.json({ status: check.status });
    return res.json({
      status: 'done',
      url: check.url,
      score: check.score,
      topLeaks: check.topLeaks,
      screenshot: check.screenshot,
      rendered: !!(check.report && check.report.facts && check.report.facts.rendered),
      renderError: (check.report && check.report.facts && check.report.facts.renderError) || null,
      checkedAt: check.completedAt
    });
  } catch (err) {
    console.error('[checks] poll failed:', err.message);
    return res.status(503).json({ error: 'The checker is having trouble right now. Try again in a few minutes.' });
  }
});

// POST /api/checks/:id/intent { intent } -> stores the visitor's
// one-tap answer to "what made you check your site today?" from the
// wait screen. First answer wins; later posts are accepted but do not
// overwrite, so an accidental second tap cannot rewrite the data.
router.post('/:id/intent', intentLimiter, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'That check was not found.' });
  const intent = String((req.body && req.body.intent) || '');
  if (!INTENT_KEYS.includes(intent)) return res.status(400).json({ error: 'That answer is not one of the choices.' });
  try {
    const check = await Check.findById(req.params.id);
    if (!check) return res.status(404).json({ error: 'That check was not found.' });
    if (!check.intent) {
      check.intent = intent;
      await check.save();
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('[checks] intent failed:', err.message);
    return res.status(503).json({ error: 'That answer could not be saved just now.' });
  }
});

// POST /api/checks/:id/report { email } -> sends the full report by
// email, stores the lead, and joins the address to the marketing list
// (disclosed at the form). An address that already unsubscribed stays
// unsubscribed; it still gets the report it just asked for, and no
// marketing after that.
router.post('/:id/report', reportLimiter, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'That check was not found.' });
  const email = String((req.body && req.body.email) || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return res.status(400).json({ error: 'Enter an email address that can receive the report.' });
  }
  try {
    const check = await Check.findById(req.params.id);
    if (!check || check.status !== 'done' || !check.report) {
      return res.status(409).json({ error: 'That check is not ready yet. Wait for the score, then ask for the report.' });
    }

    const existing = await Subscriber.findOne({ email });
    const stillUnsubscribed = existing && existing.status === 'unsubscribed';
    if (!stillUnsubscribed) {
      await Subscriber.findOneAndUpdate(
        { email },
        { $set: { status: 'subscribed', source: 'website-checker' }, $setOnInsert: { firstWebsite: check.url } },
        { upsert: true }
      );
    }

    const lead = await Lead.create({
      email,
      website: check.url,
      hostname: check.hostname,
      score: check.score,
      topLeaks: check.topLeaks,
      checkId: check._id,
      intent: check.intent || null,
      marketingOptIn: !stillUnsubscribed
    });

    const sent = await mail.sendReportEmail({ to: email, url: check.url, report: check.report, screenshot: check.screenshot });
    lead.reportSentAt = sent.stubbed ? null : new Date();
    lead.reportStubbed = !!sent.stubbed;
    if (sent.stubbed) lead.lastReportEmailHtml = sent.html;
    await lead.save();

    try {
      const note = await mail.sendLeadNotification({ lead, report: check.report });
      if (!note.stubbed) { lead.notifiedAt = new Date(); await lead.save(); }
    } catch (err) {
      console.error('[checks] lead notification failed:', err.message);
    }

    return res.json({ ok: true, reportByEmail: true });
  } catch (err) {
    console.error('[checks] report failed:', err.message);
    return res.status(503).json({ error: 'The report could not be sent just now. Try again in a few minutes.' });
  }
});

module.exports = router;
