const mongoose = require('mongoose');

// Singleton site-wide settings (one document, key 'global').
// phoenixesEnabled is the master switch for the animated phoenix
// background birds. It defaults to OFF: the phoenixes do not show
// for anyone until the owner turns them on from the dashboard.
// everydayDealPercent is the owner's everyday discount, used only
// when no dated seasonal campaign is active (Carter, Dec 1, 2026).
// It defaults to 0: at 0 there is no everyday deal at all and
// nothing about a deal shows anywhere. There is no separate on/off
// toggle; the percentage alone is the control.
const siteSettingsSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, default: 'global' },
  phoenixesEnabled: { type: Boolean, default: false },
  everydayDealPercent: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('SiteSettings', siteSettingsSchema);
