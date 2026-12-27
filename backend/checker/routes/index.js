const express = require('express');
const { Subscriber } = require('../models');
const { verifyEmailSig } = require('../services/mail.service');

const router = express.Router();

router.get('/health', (req, res) => res.json({ ok: true, service: 'website-checker' }));

// One-click unsubscribe, same contract as the Phoenix Mail platform:
// an HMAC-signed link per recipient. Flipping the subscriber here is
// honored by every future marketing send from this list.
router.get('/unsubscribe', async (req, res) => {
  const { email, sig } = req.query;
  if (!email || !sig || !verifyEmailSig(email, sig)) {
    return res.status(403).send('Invalid signature. Unsubscribe link forged or expired.');
  }
  try {
    await Subscriber.findOneAndUpdate(
      { email: String(email).toLowerCase() },
      { $set: { status: 'unsubscribed', unsubscribedAt: new Date() } },
      { upsert: true }
    );
    return res.send('<h1>You have been unsubscribed.</h1><p>We will not contact you or your business again.</p>');
  } catch (err) {
    console.error('[unsubscribe] failed:', err.message);
    return res.status(500).send('Error processing unsubscribe request.');
  }
});

// Token-protected pull of the subscribed list, so the Phoenix Mail
// system (where the holiday and general marketing sends live) can sync
// who to email. Disabled unless ADMIN_EXPORT_KEY is set.
router.get('/subscribers/export', async (req, res) => {
  if (!process.env.ADMIN_EXPORT_KEY) return res.status(404).json({ error: 'Not found.' });
  if (req.get('x-admin-key') !== process.env.ADMIN_EXPORT_KEY) return res.status(403).json({ error: 'Forbidden.' });
  const subs = await Subscriber.find({ status: 'subscribed' }).select('email createdAt firstWebsite').lean();
  return res.json({ count: subs.length, subscribers: subs });
});

module.exports = router;
