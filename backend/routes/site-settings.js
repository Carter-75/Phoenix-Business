const express = require('express');
const router = express.Router();
const ownerAuth = require('../middleware/owner-auth');
const SiteSettings = require('../models/SiteSettings');
const promotionService = require('../services/promotion.service');

async function getSettingsDoc() {
  let doc = await SiteSettings.findOne({ key: 'global' });
  if (!doc) {
    doc = await SiteSettings.create({ key: 'global' });
  }
  return doc;
}

function settingsPayload(doc) {
  const pct = Math.round(Number(doc.everydayDealPercent));
  return {
    phoenixesEnabled: !!doc.phoenixesEnabled,
    everydayDealPercent: Number.isFinite(pct) ? Math.max(0, Math.min(100, pct)) : 0
  };
}

// @route   GET /api/site-settings
// @desc    Public site settings every visitor's app reads on load.
//          Fails closed: if the setting cannot be read, phoenixes stay off.
router.get('/', async (req, res) => {
  try {
    const doc = await getSettingsDoc();
    res.json(settingsPayload(doc));
  } catch (err) {
    res.json({ phoenixesEnabled: false, everydayDealPercent: 0 });
  }
});

// @route   PATCH /api/site-settings
// @desc    Owner only: update site settings. Accepts phoenixesEnabled
//          (boolean) and/or everydayDealPercent (integer 0 to 100;
//          0 means no everyday deal, Carter, Dec 1, 2026). There is
//          no separate on/off toggle for the deal: the percentage
//          alone is the control.
router.patch('/', ownerAuth, async (req, res) => {
  try {
    const body = req.body || {};
    const hasPhoenixes = Object.prototype.hasOwnProperty.call(body, 'phoenixesEnabled');
    const hasEveryday = Object.prototype.hasOwnProperty.call(body, 'everydayDealPercent');
    if (!hasPhoenixes && !hasEveryday) {
      return res.status(400).json({ error: 'Nothing to update.' });
    }
    if (hasPhoenixes && typeof body.phoenixesEnabled !== 'boolean') {
      return res.status(400).json({ error: 'phoenixesEnabled must be true or false.' });
    }
    let everyday = null;
    if (hasEveryday) {
      everyday = Math.round(Number(body.everydayDealPercent));
      if (!Number.isFinite(everyday) || everyday < 0 || everyday > 100) {
        return res.status(400).json({ error: 'everydayDealPercent must be a whole number from 0 to 100.' });
      }
    }
    const doc = await getSettingsDoc();
    if (hasPhoenixes) doc.phoenixesEnabled = body.phoenixesEnabled;
    if (hasEveryday) doc.everydayDealPercent = everyday;
    await doc.save();
    if (hasEveryday) {
      // Pricing resolves promotions synchronously from a cache;
      // update it now so the new percentage applies immediately.
      promotionService.setEverydayDealPercent(doc.everydayDealPercent);
    }
    res.json(settingsPayload(doc));
  } catch (err) {
    console.error('Error updating site settings:', err);
    res.status(500).json({ error: 'Could not update site settings.' });
  }
});

module.exports = router;
