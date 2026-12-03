// Marketing list subscription for audit-form signups (Carter,
// Dec 3, 2026: "the audit stuff all of it should subscribe u to the
// marketing").
//
// The one marketing list lives in the website-checker database (the
// Subscriber collection the checker itself writes to), so this service
// opens a second Mongoose connection to the same cluster with dbName
// 'website-checker'. Semantics mirror the checker's own report
// handler: a brand new address is inserted as subscribed, and an
// address already on the list is left exactly as it is, so someone who
// unsubscribed is never silently resubscribed by submitting a form.
// Every failure is swallowed by the caller path: a list hiccup must
// never fail a saved audit request.
const mongoose = require('mongoose');

const SubscriberSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  status: { type: String, enum: ['subscribed', 'unsubscribed'], default: 'subscribed', index: true },
  source: { type: String, default: 'website-checker' },
  firstWebsite: { type: String, default: null },
  unsubscribedAt: { type: Date, default: null }
}, { timestamps: true });

let subscriberModelPromise = null;

function getSubscriberModel() {
  if (!subscriberModelPromise) {
    subscriberModelPromise = (async () => {
      const uri = process.env.MONGODB_URI ? process.env.MONGODB_URI.replace(/^["']|["']$/g, '') : null;
      if (!uri) return null;
      const conn = mongoose.createConnection(uri, { dbName: 'website-checker' });
      await conn.asPromise();
      return conn.model('Subscriber', SubscriberSchema);
    })().catch(() => null);
  }
  return subscriberModelPromise;
}

// The upsert step on its own, so tests can drive it with a model double.
async function subscribeWithModel(Subscriber, email, source, website) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return false;
  await Subscriber.findOneAndUpdate(
    { email: normalized },
    { $setOnInsert: { email: normalized, status: 'subscribed', source, firstWebsite: website || null } },
    { upsert: true }
  );
  return true;
}

async function subscribeToMarketingList(email, source, website) {
  try {
    const Subscriber = await getSubscriberModel();
    if (!Subscriber) {
      console.error('[marketing-list] subscriber store unavailable');
      return false;
    }
    const ok = await subscribeWithModel(Subscriber, email, source, website);
    if (ok) console.info('[marketing-list] audit signup recorded');
    return ok;
  } catch (err) {
    console.error('[marketing-list] subscribe failed:', err && err.name);
    return false;
  }
}

module.exports = { subscribeToMarketingList, subscribeWithModel };
