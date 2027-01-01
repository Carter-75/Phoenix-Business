/**
 * Email-first capture (Jan 1, 2027): the offer email copy must match
 * the welcome discount mechanics in welcome.service.js (standard 5%
 * for public addresses, attaches automatically at account creation,
 * no code), must state no prices, and the handler must save the
 * signup with its page source before sending.
 *
 * Run: node --test backend/tests/email-first.test.cjs
 * No database or SMTP needed: the Signup model and the send,
 * subscribe, and notify functions are stubbed in-process.
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const { buildOfferEmail, createEmailFirstHandler } = require('../services/email-first.service');

test('offer email states the standard 5 percent and the real mechanic', () => {
  const { subject, text } = buildOfferEmail('someone@example.com');
  assert.match(subject, /5%/);
  assert.match(text, /attaches to your account automatically/);
  assert.match(text, /no code to enter/i);
  assert.match(text, /someone@example\.com/);
  assert.match(text, /phoenixwebsites\.ai\/audit/);
  assert.match(text, /PATH 2: YOU DO NOT HAVE A WEBSITE YET/);
  assert.doesNotMatch(text, /\$\d/);
  assert.doesNotMatch(text, /—/);
});

test('offer email resolves the pipeline test account percent from the same rule', () => {
  const { subject } = buildOfferEmail('mattjkrl@gmail.com');
  assert.match(subject, /99%/);
});

function fakeRes() {
  return {
    statusCode: null,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; }
  };
}

function makeHandler(overrides = {}) {
  const state = { records: [], sent: [], subscribed: [], notified: [] };
  const Signup = {
    findOne: async ({ email }) => state.records.find(r => r.email === email) || null,
    create: async (doc) => { const record = { _id: 'id-' + state.records.length, offerEmailStatus: 'pending', ...doc }; state.records.push(record); return record; },
    updateOne: async ({ _id }, { $set }) => { Object.assign(state.records.find(r => r._id === _id), $set); }
  };
  const handler = createEmailFirstHandler({
    Signup,
    subscribe: async (email) => { state.subscribed.push(email); },
    sendOffer: async (email) => { state.sent.push(email); },
    notifyOwner: async (data) => { state.notified.push(data); },
    ...overrides
  });
  return { handler, state };
}

test('handler saves with source, sends the offer, and notifies', async () => {
  const { handler, state } = makeHandler();
  const res = fakeRes();
  await handler({ body: { email: 'New@Example.com', source: 'audit', attribution: { utm_source: 'facebook' } } }, res);
  assert.equal(res.statusCode, 201);
  assert.equal(state.records.length, 1);
  assert.equal(state.records[0].email, 'new@example.com');
  assert.equal(state.records[0].source, 'audit');
  assert.equal(state.records[0].attribution.utm_source, 'facebook');
  assert.equal(state.records[0].offerEmailStatus, 'sent');
  assert.deepEqual(state.sent, ['new@example.com']);
  assert.deepEqual(state.subscribed, ['new@example.com']);
  assert.equal(state.notified[0].source, 'audit');
});

test('handler rejects a bad email and defaults the source to home', async () => {
  const { handler, state } = makeHandler();
  const bad = fakeRes();
  await handler({ body: { email: 'not-an-email' } }, bad);
  assert.equal(bad.statusCode, 400);
  assert.equal(state.records.length, 0);
  const ok = fakeRes();
  await handler({ body: { email: 'a@b.co' } }, ok);
  assert.equal(ok.statusCode, 201);
  assert.equal(state.records[0].source, 'home');
});

test('a repeat signup re-sends the offer without a second record', async () => {
  const { handler, state } = makeHandler();
  await handler({ body: { email: 'a@b.co', source: 'home' } }, fakeRes());
  const res = fakeRes();
  await handler({ body: { email: 'a@b.co', source: 'home' } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(state.records.length, 1);
  assert.equal(state.sent.length, 2);
  assert.equal(state.notified[1].returning, true);
});

test('a failed offer send reports honestly and leaves the record pending', async () => {
  const { handler, state } = makeHandler({ sendOffer: async () => { throw new Error('smtp down'); } });
  const res = fakeRes();
  await handler({ body: { email: 'a@b.co', source: 'home' } }, res);
  assert.equal(res.statusCode, 503);
  assert.equal(state.records[0].offerEmailStatus, 'pending');
});
